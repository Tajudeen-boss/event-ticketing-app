import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { generateQRCodeUrl } from "@/lib/qr";
import { sendTicketEmail } from "@/lib/email";
import { z } from "zod";
import crypto from "crypto";

const approveSchema = z.object({
  attendeeId: z.string(),
  eventId: z.string(),
});

export async function POST(request: NextRequest) {
  try {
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

    const event = await db.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        name: true,
        eventDate: true,
        organizerId: true,
      },
    });

    if (!event || event.organizerId !== adminId) {
      return NextResponse.json(
        { error: "Unauthorized to approve registrations for this event" },
        { status: 403 }
      );
    }

    const attendee = await db.attendee.findUnique({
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

    const ticketCode = crypto.randomBytes(8).toString("hex").toUpperCase();

    const qrData = {
      attendeeId: attendee.id,
      eventId: event.id,
      email: attendee.email,
      ticketCode,
      timestamp: Date.now(),
    };

    const qrCodeDataUrl = await generateQRCodeUrl(qrData);

    const updatedAttendee = await db.attendee.update({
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

    // 🔥 NON-BLOCKING EMAIL
    sendTicketEmail({
      attendeeEmail: attendee.email,
      attendeeName: `${attendee.firstName} ${attendee.lastName}`,
      eventName: event.name,
      eventDate: event.eventDate,
      ticketCode,
      qrCode: qrCodeDataUrl,
    }).catch((err) => {
      console.error("Ticket email failed:", err);
    });

    return NextResponse.json(
      {
        success: true,
        message: "Registration approved",
        attendee: {
          id: updatedAttendee.id,
          status: updatedAttendee.status,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Approval error:", error);
    return NextResponse.json(
      { error: "Failed to approve registration" },
      { status: 500 }
    );
  }
}
