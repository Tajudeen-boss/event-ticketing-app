import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getAdminSession } from "@/lib/auth";
import { generateQRCodeDataUrl } from "@/lib/qr";
import { sendTicketEmail } from "@/lib/email";
import { z } from "zod";
import crypto from "crypto";

const prisma = new PrismaClient();

const approveSchema = z.object({
  attendeeId: z.string(),
  eventId: z.string(),
});

export async function POST(request: NextRequest) {
  try {
    // Check admin session
    const { adminId } = await getAdminSession();

    if (!adminId) {
      return NextResponse.json(
        { error: "Unauthorized. Please login as an organizer." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validation = approveSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid request data" },
        { status: 400 }
      );
    }

    const { attendeeId, eventId } = validation.data;

    // Get event and verify ownership
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: { admin: true },
    });

    if (!event || event.organizerId !== adminId) {
      return NextResponse.json(
        { error: "Unauthorized to approve registrations for this event" },
        { status: 403 }
      );
    }

    // Get attendee
    const attendee = await prisma.attendee.findUnique({
      where: { id: attendeeId },
    });

    if (!attendee || attendee.eventId !== eventId) {
      return NextResponse.json(
        { error: "Attendee not found" },
        { status: 404 }
      );
    }

    if (attendee.status !== "PENDING") {
      return NextResponse.json(
        { error: "Registration is not in pending status" },
        { status: 400 }
      );
    }

    // Generate ticket code and QR code
    const ticketCode = crypto.randomBytes(8).toString("hex").toUpperCase();
    const qrData = {
      attendeeId: attendee.id,
      eventId: event.id,
      email: attendee.email,
      ticketCode,
      timestamp: Date.now(),
    };

    const qrCodeDataUrl = await generateQRCodeDataUrl(qrData);

    // Update attendee with approval
    const updatedAttendee = await prisma.attendee.update({
      where: { id: attendeeId },
      data: {
        status: "APPROVED",
        isVerified: true,
        verifiedAt: new Date(),
        ticketCode,
        qrCode: qrCodeDataUrl,
        ticketGenerated: true,
        ticketSentAt: new Date(),
      },
    });

    // Send approval email with QR code
    await sendTicketEmail({
      attendeeEmail: attendee.email,
      attendeeName: `${attendee.firstName} ${attendee.lastName}`,
      eventName: event.name,
      eventDate: event.eventDate,
      ticketCode,
      qrCode: qrCodeDataUrl,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Registration approved and ticket sent",
        attendee: {
          id: updatedAttendee.id,
          email: updatedAttendee.email,
          status: updatedAttendee.status,
          ticketCode: updatedAttendee.ticketCode,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[v0] Approval error:", error);
    return NextResponse.json(
      { error: "Failed to approve registration" },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
