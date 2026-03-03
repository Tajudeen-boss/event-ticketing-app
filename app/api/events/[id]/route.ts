import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const params = await context.params;
    const id = params.id;

    if (!id) {
      return NextResponse.json({ error: "Missing event ID" }, { status: 400 });
    }

    const event = await db.event.findUnique({
      where: { id },
      include: {
        ticketTypes: true,
        admin: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: {
            attendees: true,
          },
        },
      },
    });

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    const now = new Date();

    const ticketTypes = event.ticketTypes.map((ticket) => {
      const isEarlyBirdActive =
        ticket.earlyBirdPrice !== null &&
        ticket.earlyBirdDeadline &&
        now < new Date(ticket.earlyBirdDeadline);

      const currentPrice = isEarlyBirdActive
        ? ticket.earlyBirdPrice
        : ticket.regularPrice;

      return {
        id: ticket.id,
        name: ticket.name,
        description: ticket.description,
        earlyBirdPrice: ticket.earlyBirdPrice,
        earlyBirdDeadline: ticket.earlyBirdDeadline,
        regularPrice: ticket.regularPrice,
        currentPrice,
        isEarlyBirdActive,
        quantity: ticket.quantity,
        quantitySold: ticket.quantitySold,
      };
    });

    const transformedEvent = {
      id: event.id,
      name: event.name,
      description: event.description,
      eventDate: event.eventDate,
      location: event.location,
      currency: event.currency,
      maxAttendees: event.maxAttendees,
      flyerUrl: event.flyerUrl,

      organizerName: event.admin.name,
      organizerEmail: event.admin.email,

      attendeeCount: event._count.attendees,

      ticketTypes,
    };

    return NextResponse.json(transformedEvent);
  } catch (error) {
    console.error("[v0] Event details error:", error);
    return NextResponse.json(
      { error: "Failed to fetch event" },
      { status: 500 },
    );
  }
}
