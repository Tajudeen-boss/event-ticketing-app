import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { z } from "zod";

const schema = z.object({
  ticketCode: z.string().min(1),
  eventId: z.string().min(1),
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
    const validation = schema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ error: "Invalid request data" }, { status: 400 });
    }

    const { ticketCode, eventId } = validation.data;

    // Verify event belongs to admin
    const event = await db.event.findUnique({
      where: { id: eventId },
      select: { id: true, organizerId: true },
    });

    if (!event || event.organizerId !== adminId) {
      return NextResponse.json(
        { error: "Unauthorized to check in for this event" },
        { status: 403 }
      );
    }

    // Find attendee by ticket code
    const attendee = await db.attendee.findUnique({
      where: { ticketCode },
    });

    if (!attendee) {
      return NextResponse.json(
        { error: "No attendee found with that ticket code" },
        { status: 404 }
      );
    }

    if (attendee.eventId !== eventId) {
      return NextResponse.json(
        { error: "Ticket does not belong to this event" },
        { status: 400 }
      );
    }

    if (attendee.status !== "APPROVED") {
      return NextResponse.json(
        { error: "Attendee is not approved for this event" },
        { status: 400 }
      );
    }

    if (attendee.checkedIn) {
      return NextResponse.json({
        success: true,
        message: "Already checked in",
        attendee: {
          id: attendee.id,
          name: `${attendee.firstName} ${attendee.lastName}`,
          email: attendee.email,
          ticketCode: attendee.ticketCode,
          checkedIn: true,
          checkedInAt: attendee.checkedInAt,
        },
      });
    }

    const updated = await db.attendee.update({
      where: { id: attendee.id },
      data: {
        checkedIn: true,
        checkedInAt: new Date(),
        checkedInBy: adminId,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Check-in successful",
      attendee: {
        id: updated.id,
        name: `${updated.firstName} ${updated.lastName}`,
        email: updated.email,
        ticketCode: updated.ticketCode,
        checkedIn: updated.checkedIn,
        checkedInAt: updated.checkedInAt,
      },
    });
  } catch (error) {
    console.error("[v0] Ticket check-in error:", error);
    return NextResponse.json({ error: "Failed to process check-in" }, { status: 500 });
  }
}
