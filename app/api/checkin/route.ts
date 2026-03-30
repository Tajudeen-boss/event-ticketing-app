import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export async function POST(request: NextRequest) {
  try {
    // Check admin authentication
    const isAuth = await isAdminAuthenticated(request);
    if (!isAuth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = await isAdminAuthenticated(request);

    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await request.json();
    const { qrData } = body;

    if (!qrData) {
      return NextResponse.json({ error: "QR data required" }, { status: 400 });
    }

    // Parse QR code data
    let parsedData;
    try {
      parsedData = JSON.parse(qrData);
    } catch (error) {
      return NextResponse.json(
        { error: "Invalid QR code format" },
        { status: 400 },
      );
    }

    const { ticketCode, attendeeId } = parsedData;

    if (!ticketCode || !attendeeId) {
      return NextResponse.json(
        { error: "Invalid ticket data" },
        { status: 400 },
      );
    }

    // Find attendee
    const attendee = await db.attendee.findUnique({
      where: { id: attendeeId },
      include: { event: true },
    });

    if (!attendee) {
      return NextResponse.json(
        { error: "Attendee not found" },
        { status: 404 },
      );
    }

    // Verify ticket code matches
    if (attendee.ticketCode !== ticketCode) {
      return NextResponse.json(
        { error: "Invalid ticket code" },
        { status: 400 },
      );
    }

    // Check if already checked in
    if (attendee.checkedIn) {
      return NextResponse.json(
        {
          success: false,
          message: "Already checked in",
          attendee: {
            id: attendee.id,
            name: `${attendee.firstName} ${attendee.lastName}`,
            email: attendee.email,
            event: attendee.event.name,
            checkedInAt: attendee.checkedInAt,
            status: "already_checked_in",
          },
        },
        { status: 200 },
      );
    }

    // Check if ticket is verified
    if (!attendee.ticketGenerated) {
      return NextResponse.json(
        { error: "Ticket not yet generated" },
        { status: 400 },
      );
    }

    // Check in the attendee
    const updatedAttendee = await db.attendee.update({
      where: { id: attendeeId },
      data: {
        checkedIn: true,
        checkedInAt: new Date(),
      },
      include: { event: true },
    });

    // Log audit
    await db.auditLog.create({
      data: {
        action: "CHECK_IN",
        attendeeId: attendee.id,
        adminEmail: admin.email,
        attendeeEmail: attendee.email,
        eventId: attendee.event.id,
        details: `Checked in at ${new Date().toISOString()}`,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Check-in successful",
      attendee: {
        id: updatedAttendee.id,
        name: `${updatedAttendee.firstName} ${updatedAttendee.lastName}`,
        email: updatedAttendee.email,
        event: updatedAttendee.event.name,
        checkedInAt: updatedAttendee.checkedInAt,
        status: "checked_in",
      },
    });
  } catch (error) {
    console.error("[checkin] error:", error);
    return NextResponse.json({ error: "Check-in failed" }, { status: 500 });
  }
}

// GET event statistics for check-in
export async function GET(request: NextRequest) {
  try {
    const isAuth = await isAdminAuthenticated(request);
    if (!isAuth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const eventId = searchParams.get("eventId");

    if (!eventId) {
      return NextResponse.json({ error: "eventId required" }, { status: 400 });
    }

    // Get event and check-in stats
    const event = await db.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        name: true,
        attendees: {
          select: {
            id: true,
            checkedIn: true,
          },
        },
      },
    });

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    const totalAttendees = event.attendees.length;
    const checkedInCount = event.attendees.filter((a) => a.checkedIn).length;

    return NextResponse.json({
      eventId: event.id,
      eventName: event.name,
      totalAttendees,
      checkedIn: checkedInCount,
      remaining: totalAttendees - checkedInCount,
      checkInPercentage:
        totalAttendees > 0
          ? Math.round((checkedInCount / totalAttendees) * 100)
          : 0,
    });
  } catch (error) {
    console.error("[checkin] GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch check-in stats" },
      { status: 500 },
    );
  }
}
