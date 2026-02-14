import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getAdminSession } from "@/lib/auth";
import { sendRejectionEmail } from "@/lib/email";
import { z } from "zod";

const prisma = new PrismaClient();

const rejectSchema = z.object({
  attendeeId: z.string(),
  eventId: z.string(),
  reason: z.string().optional(),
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
    const validation = rejectSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid request data" },
        { status: 400 }
      );
    }

    const { attendeeId, eventId, reason } = validation.data;

    // Get event and verify ownership
    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event || event.organizerId !== adminId) {
      return NextResponse.json(
        { error: "Unauthorized to reject registrations for this event" },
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

    // Update attendee with rejection
    const updatedAttendee = await prisma.attendee.update({
      where: { id: attendeeId },
      data: {
        status: "REJECTED",
        rejectionReason: reason,
      },
    });

    // Send rejection email
    await sendRejectionEmail(
      attendee.email,
      `${attendee.firstName} ${attendee.lastName}`,
      event.name,
      reason
    );

    return NextResponse.json(
      {
        success: true,
        message: "Registration rejected and notification sent",
        attendee: {
          id: updatedAttendee.id,
          email: updatedAttendee.email,
          status: updatedAttendee.status,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[v0] Rejection error:", error);
    return NextResponse.json(
      { error: "Failed to reject registration" },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
