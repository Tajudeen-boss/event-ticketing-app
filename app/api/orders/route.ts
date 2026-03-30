import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      eventId,
      firstName,
      lastName,
      attendeeEmail,
      attendeePhone,
      selectedTickets,
      currency,
    } = body;

    // --- Validate required fields ---
    if (
      !eventId ||
      !firstName ||
      !lastName ||
      !attendeeEmail ||
      !selectedTickets
    ) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    // --- Ensure only 1 ticket selected ---
    const ticketEntries = Object.entries(selectedTickets);
    if (ticketEntries.length !== 1 || ticketEntries[0][1] !== 1) {
      return NextResponse.json(
        { error: "Only one ticket can be purchased per email." },
        { status: 400 },
      );
    }

    const [ticketTypeId] = Object.keys(selectedTickets);

    // --- Verify event exists ---
    const event = await db.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        ticketTypes: true,
      },
    });

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    // --- Check if attendee already exists for this event ---
    const existingAttendee = await db.attendee.findUnique({
      where: {
        eventId_email: {
          eventId,
          email: attendeeEmail,
        },
      },
    });

    if (existingAttendee) {
      return NextResponse.json(
        { error: "This email already has a ticket for this event." },
        { status: 409 },
      );
    }

    // --- Validate ticket type ---
    const ticketType = event.ticketTypes.find((t) => t.id === ticketTypeId);
    if (!ticketType) {
      return NextResponse.json(
        { error: "Invalid ticket type" },
        { status: 400 },
      );
    }

    // Calculate current price
    const isEarlyBird = ticketType.earlyBirdDeadline && new Date() < new Date(ticketType.earlyBirdDeadline);
    const currentPrice = isEarlyBird && ticketType.earlyBirdPrice !== null
      ? ticketType.earlyBirdPrice
      : ticketType.regularPrice;

    // --- Create attendee (single record) ---
    const [attendee, order] = await db.$transaction([
      db.attendee.create({
        data: {
          email: attendeeEmail,
          firstName,
          lastName,
          phoneNumber: attendeePhone,
          eventId,
          ticketType: ticketType.name,
        },
      }),
      db.ticketType.update({
        where: { id: ticketTypeId },
        data: {
          quantitySold: { increment: 1 },
        },
      }),
      db.order.create({
        data: {
          eventId,
          attendeeEmail,
          attendeePhone,
          ticketTypeId,
          quantity: 1,
          totalPrice: currentPrice,
          currency: currency || "USD",
          orderStatus: "PENDING",
          paymentStatus: "UNPAID",
        },
      }),
    ]);

    return NextResponse.json(
      { ...order, attendeeId: attendee.id },
      { status: 201 },
    );
  } catch (error) {
    console.error("[orders] POST error:", error);
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const eventId = request.nextUrl.searchParams.get("eventId");

    const orders = await db.order.findMany({
      where: eventId ? { eventId } : {},
      include: { event: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error("[orders] GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch orders" },
      { status: 500 },
    );
  }
}
