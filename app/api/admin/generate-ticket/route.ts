import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { sendTicketEmail } from "@/lib/email";
import QRCode from "qrcode";
import { randomBytes } from "crypto";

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
    const { attendeeId } = body;

    if (!attendeeId) {
      return NextResponse.json(
        { error: "attendeeId required" },
        { status: 400 },
      );
    }

    // Get attendee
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

    if (!attendee.isVerified) {
      return NextResponse.json(
        { error: "Attendee not verified" },
        { status: 400 },
      );
    }

    if (attendee.ticketGenerated) {
      return NextResponse.json(
        { error: "Ticket already generated" },
        { status: 400 },
      );
    }

    // Generate unique ticket code
    const ticketCode = `TKT-${attendee.event.id.substring(0, 4)}-${randomBytes(4).toString("hex").toUpperCase()}`;

    // Generate QR code data (embed ticket code and event info)
    const qrData = JSON.stringify({
      ticketCode,
      attendeeId: attendee.id,
      attendeeEmail: attendee.email,
      eventId: attendee.event.id,
      eventName: attendee.event.name,
      eventDate: attendee.event.eventDate,
    });

    // Generate QR code as data URL
    const qrCodeUrl = await QRCode.toDataURL(qrData, {
      width: 300,
      margin: 2,
      color: {
        dark: "#000000",
        light: "#FFFFFF",
      },
    });

    // Update attendee with ticket info
    const updatedAttendee = await db.attendee.update({
      where: { id: attendeeId },
      data: {
        ticketGenerated: true,
        ticketCode,
        qrCode: qrCodeUrl,
        ticketSentAt: new Date(),
      },
      include: { event: true },
    });

    // Send email with ticket
    try {
      await sendTicketEmail({
        attendeeEmail: updatedAttendee.email,
        attendeeName: `${updatedAttendee.firstName} ${updatedAttendee.lastName}`,
        eventName: updatedAttendee.event.name,
        eventDate: updatedAttendee.event.eventDate,
        ticketCode: updatedAttendee.ticketCode!,
        qrCode: updatedAttendee.qrCode!,
      });
    } catch (emailError) {
      console.error("Failed to send ticket email:", emailError);
      // Continue anyway - ticket is still generated
    }

    // Log audit
    await db.auditLog.create({
      data: {
        action: "TICKET_GENERATED",
        attendeeId: attendee.id,
        adminEmail: admin.email,
        attendeeEmail: attendee.email,
        eventId: attendee.event.id,
        details: `Ticket ${ticketCode} generated and email sent`,
      },
    });

    return NextResponse.json({
      success: true,
      ticket: {
        ticketCode: updatedAttendee.ticketCode,
        qrCode: updatedAttendee.qrCode,
        attendeeId: updatedAttendee.id,
        attendeeEmail: updatedAttendee.email,
        attendeeName: `${updatedAttendee.firstName} ${updatedAttendee.lastName}`,
        eventName: updatedAttendee.event.name,
        eventDate: updatedAttendee.event.eventDate,
      },
    });
  } catch (error) {
    console.error("[generate-ticket] error:", error);
    return NextResponse.json(
      { error: "Failed to generate ticket" },
      { status: 500 },
    );
  }
}
