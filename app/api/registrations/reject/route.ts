import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { sendRejectionEmail } from "@/lib/email";
import { z } from "zod";

const rejectSchema = z.object({
  attendeeId: z.string(),
  eventId: z.string(),
  reason: z.string().optional(),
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
    const validation = rejectSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid request data" },
        { status: 400 }
      );
    }

    const { attendeeId, eventId, reason } = validation.data;

    const event = await db.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        name: true,
        organizerId: true,
      },
    });

    if (!event || event.organizerId !== adminId) {
      return NextResponse.json(
        { error: "Unauthorized to reject registrations for this event" },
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

    const updatedAttendee = await db.attendee.update({
      where: { id: attendeeId },
      data: {
        status: "REJECTED",
        rejectionReason: reason,
      },
    });

    // 🔥 NON-BLOCKING EMAIL
    sendRejectionEmail(
      attendee.email,
      `${attendee.firstName} ${attendee.lastName}`,
      event.name,
      reason
    ).catch((err) => {
      console.error("Rejection email failed:", err);
    });

    return NextResponse.json(
      {
        success: true,
        message: "Registration rejected",
        attendee: {
          id: updatedAttendee.id,
          status: updatedAttendee.status,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Rejection error:", error);
    return NextResponse.json(
      { error: "Failed to reject registration" },
      { status: 500 }
    );
  }
}
