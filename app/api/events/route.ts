import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { z } from "zod";

// GET all events
export async function GET() {
  try {
    const events = await db.event.findMany({
      where: {
        eventDate: {
          gte: new Date(),
        },
      },
      orderBy: {
        eventDate: "asc",
      },
      include: {
        ticketTypes: true,
        admin: {
          select: {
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

    // Add compatibility for EventSelector
    const transformedEvents = events.map((event) => {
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
          earlyBirdPrice: ticket.earlyBirdPrice,
          earlyBirdDeadline: ticket.earlyBirdDeadline,
          regularPrice: ticket.regularPrice,
          currentPrice,
          isEarlyBirdActive,
          quantity: ticket.quantity,
          quantitySold: ticket.quantitySold,
        };
      });

      return {
        id: event.id,
        name: event.name,
        description: event.description,
        eventDate: event.eventDate,
        location: event.location,
        currency: event.currency,
        maxAttendees: event.maxAttendees,
        organizerId: event.organizerId,
        ticketTypes,
      };
    });

    return NextResponse.json(transformedEvents);
  } catch (error) {
    console.error("[v0] Events GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch events" },
      { status: 500 },
    );
  }
}

const createEventSchema = z.object({
  name: z.string().min(1, "Event name is required"),
  description: z.string().optional(),
  eventDate: z.string(),
  location: z.string().min(1, "Location is required"),
  maxAttendees: z.number().optional(),
  bankName: z.string().optional(),
  accountNumber: z.string().optional(),
  accountName: z.string().optional(),
  currency: z.string().default("USD"),
  ticketTypes: z
    .array(
      z.object({
        name: z.string(),
        description: z.string().optional(),
        earlyBirdPrice: z.number().optional().nullable(),
        earlyBirdDeadline: z.string().optional().nullable(),
        regularPrice: z.number(),
        regularDeadline: z.string().optional().nullable(),
        quantity: z.number().optional().nullable(),
      }),
    )
    .optional(),
  flyerUrl: z.string().optional(),
});

// POST create a new event
export async function POST(request: NextRequest) {
  try {
    // Check if user is authenticated
    const { adminId } = await getAdminSession();

    if (!adminId) {
      return NextResponse.json(
        { error: "Unauthorized. Please login as an organizer." },
        { status: 401 },
      );
    }

    const body = await request.json();
    const validation = createEventSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.errors[0].message },
        { status: 400 },
      );
    }

    const {
      name,
      description,
      eventDate,
      location,
      maxAttendees,
      bankName,
      accountNumber,
      accountName,
      currency,
      ticketTypes,
      flyerUrl,
    } = validation.data;

    // Get admin details
    const admin = await db.admin.findUnique({
      where: { id: adminId },
    });

    if (!admin) {
      return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    }

    // Create event
    const event = await db.event.create({
      data: {
        name,
        description,
        eventDate: new Date(eventDate),
        location,
        maxAttendees: maxAttendees || 1000,
        bankName,
        accountNumber,
        accountName,
        currency,
        organizerId: adminId,
        flyerUrl,
        ticketTypes: {
          create:
            ticketTypes?.map((tt) => ({
              name: tt.name,
              description: tt.description,
              earlyBirdPrice: tt.earlyBirdPrice,
              earlyBirdDeadline:
                tt.earlyBirdDeadline &&
                !isNaN(new Date(tt.earlyBirdDeadline).getTime())
                  ? new Date(tt.earlyBirdDeadline)
                  : null,
              regularPrice: tt.regularPrice,
              regularDeadline:
                tt.regularDeadline &&
                !isNaN(new Date(tt.regularDeadline).getTime())
                  ? new Date(tt.regularDeadline)
                  : null,
              quantity: tt.quantity,
            })) || [],
        },
      },
      include: {
        ticketTypes: true,
      },
    });

    return NextResponse.json(event, { status: 201 });
  } catch (error) {
    console.error("[v0] Events POST error:", error);
    return NextResponse.json(
      { error: "Failed to create event" },
      { status: 500 },
    );
  }
}
