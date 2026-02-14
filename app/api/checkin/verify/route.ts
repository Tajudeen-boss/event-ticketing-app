import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getAdminSession } from "@/lib/auth";
import { verifyQRCodeData } from "@/lib/qr";
import { z } from "zod";

const prisma = new PrismaClient();

const verifySchema = z.object({
  qrData: z.string(),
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
    const validation = verifySchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid request data" },
        { status: 400 }
      );
    }

    const { qrData, eventId } = validation.data;

    // Verify event belongs to admin
    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event || event.organizerId !== adminId) {
      return NextResponse.json(
        { error: "Unauthorized to check in for this event" },
        { status: 403 }
      );
    }

    // Parse and verify QR code
    const qrCodeData = verifyQRCodeData(qrData);

    if (!qrCodeData) {
      return NextResponse.json(
        { error: "Invalid QR code format" },
        { status: 400 }
      );
    }

    // Verify QR code belongs to the correct event
    if (qrCodeData.eventId !== eventId) {
      return NextResponse.json(
        { error: "QR code does not belong to this event" },
        { status: 400 }
      );
    }

    // Get attendee
    const attendee = await prisma.attendee.findUnique({
      where: { id: qrCodeData.attendeeId },
    });

    if (!attendee) {
      return NextResponse.json(
        { error: "Attendee not found" },
        { status: 404 }
      );
    }

    // Verify ticket code matches
    if (attendee.ticketCode !== qrCodeData.ticketCode) {
      return NextResponse.json(
        { error: "Ticket code mismatch" },
        { status: 400 }
      );
    }

    // Check if already checked in
    if (attendee.checkedIn) {
      return NextResponse.json(
        {
          success: true,
          message: "Already checked in",
          attendee: {
            id: attendee.id,
            name: `${attendee.firstName} ${attendee.lastName}`,
            email: attendee.email,
            checkedIn: true,
            checkedInAt: attendee.checkedInAt,
          },
        },
        { status: 200 }
      );
    }

    // Update attendance
    const updatedAttendee = await prisma.attendee.update({
      where: { id: attendee.id },
      data: {
        checkedIn: true,
        checkedInAt: new Date(),
        checkedInBy: adminId,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Check-in successful",
        attendee: {
          id: updatedAttendee.id,
          name: `${updatedAttendee.firstName} ${updatedAttendee.lastName}`,
          email: updatedAttendee.email,
          ticketCode: updatedAttendee.ticketCode,
          checkedIn: updatedAttendee.checkedIn,
          checkedInAt: updatedAttendee.checkedInAt,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[v0] Check-in error:", error);
    return NextResponse.json(
      { error: "Failed to verify check-in" },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
