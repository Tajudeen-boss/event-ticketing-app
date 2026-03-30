import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";

const ticketTypeSchema = z.object({
  name: z.string().min(1, "Ticket type name is required"),
  description: z.string().optional(),
  earlyBirdPrice: z.number().nullable().optional(),
  earlyBirdDeadline: z.string().nullable().optional(),
  regularPrice: z.number().nonnegative("Regular price must be 0 or higher"),
  regularDeadline: z.string().nullable().optional(),
  quantity: z.number().int().positive().nullable().optional(),
});

const eventSchema = z
  .object({
    name: z.string().min(1, "Event name is required"),
    description: z.string().optional(),
    eventDate: z.string().min(1, "Event date is required"),
    location: z.string().min(1, "Location is required"),
    maxAttendees: z.number().int().positive("Capacity must be greater than 0"),
    bankName: z.string().optional(),
    accountNumber: z.string().optional(),
    accountName: z.string().optional(),
    currency: z.string().default("USD"),
    pricingMode: z.enum(["PAID", "FREE"]).default("PAID"),
    ticketTypes: z.array(ticketTypeSchema).default([]),
    flyerUrl: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.pricingMode === "PAID") {
      if (data.ticketTypes.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["ticketTypes"],
          message: "Add at least one ticket type for a paid event",
        });
      }

      if (!data.bankName || !data.accountNumber || !data.accountName) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["bankName"],
          message: "Bank details are required for paid events",
        });
      }
    }
  });

function serializeTicket(ticket: {
  id: string;
  name: string;
  earlyBirdPrice: number | null;
  earlyBirdDeadline: Date | null;
  regularPrice: number;
  quantity: number | null;
  quantitySold: number;
}) {
  const now = new Date();
  const isEarlyBirdActive =
    ticket.earlyBirdPrice !== null &&
    ticket.earlyBirdDeadline !== null &&
    now < new Date(ticket.earlyBirdDeadline);

  return {
    id: ticket.id,
    name: ticket.name,
    earlyBirdPrice: ticket.earlyBirdPrice,
    earlyBirdDeadline: ticket.earlyBirdDeadline,
    regularPrice: ticket.regularPrice,
    currentPrice: isEarlyBirdActive ? ticket.earlyBirdPrice : ticket.regularPrice,
    isEarlyBirdActive,
    quantity: ticket.quantity,
    quantitySold: ticket.quantitySold,
  };
}

function serializeEvent(event: any) {
  const ticketTypes = event.ticketTypes.map(serializeTicket);
  const paidPrices = ticketTypes
    .map((ticket: any) => Number(ticket.currentPrice))
    .filter((price: number) => !Number.isNaN(price));

  return {
    id: event.id,
    name: event.name,
    description: event.description,
    eventDate: event.eventDate,
    location: event.location,
    currency: event.currency,
    maxAttendees: event.maxAttendees,
    organizerId: event.organizerId,
    organizerName: event.admin?.name,
    organizerEmail: event.admin?.email,
    flyerUrl: event.flyerUrl,
    pricingMode: event.pricingMode,
    bankName: event.bankName,
    accountNumber: event.accountNumber,
    accountName: event.accountName,
    ticketTypes,
    _count: event._count,
    startingPrice: event.pricingMode === "FREE" ? 0 : paidPrices[0] ?? 0,
  };
}

function normalizeTicketTypes(ticketTypes: z.infer<typeof ticketTypeSchema>[]) {
  return ticketTypes.map((ticket) => ({
    name: ticket.name,
    description: ticket.description,
    earlyBirdPrice: ticket.earlyBirdPrice ?? null,
    earlyBirdDeadline:
      ticket.earlyBirdDeadline &&
      !Number.isNaN(new Date(ticket.earlyBirdDeadline).getTime())
        ? new Date(ticket.earlyBirdDeadline)
        : null,
    regularPrice: ticket.regularPrice,
    regularDeadline:
      ticket.regularDeadline &&
      !Number.isNaN(new Date(ticket.regularDeadline).getTime())
        ? new Date(ticket.regularDeadline)
        : null,
    quantity: ticket.quantity ?? null,
  }));
}

async function loadSerializedEventForResponse(id: string, fallbackPricingMode: "PAID" | "FREE") {
  try {
    const event = await db.event.findUnique({
      where: { id },
      select: {
        ...sharedEventSelect,
        pricingMode: true,
      },
    });

    return event ? serializeEvent(event) : null;
  } catch (error) {
    if (!isMissingPricingModeColumn(error)) throw error;

    const event = await db.event.findUnique({
      where: { id },
      select: sharedEventSelect,
    });

    return event ? serializeEvent({ ...event, pricingMode: fallbackPricingMode }) : null;
  }
}

function isMissingPricingModeColumn(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2022" &&
    String(error.meta?.column).includes("pricingMode")
  );
}

const sharedEventSelect = {
  id: true,
  name: true,
  description: true,
  eventDate: true,
  location: true,
  currency: true,
  maxAttendees: true,
  organizerId: true,
  flyerUrl: true,
  bankName: true,
  accountNumber: true,
  accountName: true,
  ticketTypes: {
    orderBy: {
      createdAt: "asc" as const,
    },
  },
  admin: {
    select: {
      name: true,
      email: true,
    },
  },
  _count: {
    select: {
      attendees: true,
      orders: true,
    },
  },
};

export async function GET(request: NextRequest) {
  try {
    const scope = request.nextUrl.searchParams.get("scope");
    const includePast = request.nextUrl.searchParams.get("includePast") === "true";
    const dateFilter = includePast
      ? {}
      : {
          eventDate: {
            gte: new Date(),
          },
        };

    if (scope === "mine") {
      const { adminId } = await getAdminSession();

      if (!adminId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      try {
        const events = await db.event.findMany({
          where: {
            organizerId: adminId,
            ...dateFilter,
          },
          orderBy: {
            eventDate: "asc",
          },
          select: {
            ...sharedEventSelect,
            pricingMode: true,
          },
        });

        return NextResponse.json(events.map(serializeEvent));
      } catch (error) {
        if (!isMissingPricingModeColumn(error)) throw error;

        const events = await db.event.findMany({
          where: {
            organizerId: adminId,
            ...dateFilter,
          },
          orderBy: {
            eventDate: "asc",
          },
          select: sharedEventSelect,
        });

        return NextResponse.json(events.map((event) => serializeEvent({ ...event, pricingMode: "PAID" })));
      }
    }

    try {
      const events = await db.event.findMany({
        where: dateFilter,
        orderBy: {
          eventDate: "asc",
        },
        select: {
          ...sharedEventSelect,
          pricingMode: true,
        },
      });

      return NextResponse.json(events.map(serializeEvent));
    } catch (error) {
      if (!isMissingPricingModeColumn(error)) throw error;

      const events = await db.event.findMany({
        where: dateFilter,
        orderBy: {
          eventDate: "asc",
        },
        select: sharedEventSelect,
      });

      return NextResponse.json(events.map((event) => serializeEvent({ ...event, pricingMode: "PAID" })));
    }
  } catch (error) {
    console.error("[events] GET error:", error);
    return NextResponse.json({ error: "Failed to fetch events" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { adminId } = await getAdminSession();

    if (!adminId) {
      return NextResponse.json(
        { error: "Unauthorized. Please login as an organizer." },
        { status: 401 },
      );
    }

    const body = await request.json();
    const validation = eventSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.errors[0].message },
        { status: 400 },
      );
    }

    const data = validation.data;
    try {
      const event = await db.event.create({
        data: {
          name: data.name,
          description: data.description,
          eventDate: new Date(data.eventDate),
          location: data.location,
          maxAttendees: data.maxAttendees,
          bankName: data.pricingMode === "PAID" ? data.bankName : null,
          accountNumber: data.pricingMode === "PAID" ? data.accountNumber : null,
          accountName: data.pricingMode === "PAID" ? data.accountName : null,
          currency: data.currency,
          pricingMode: data.pricingMode,
          organizerId: adminId,
          flyerUrl: data.flyerUrl,
          ticketTypes: {
            create: data.pricingMode === "PAID" ? normalizeTicketTypes(data.ticketTypes) : [],
          },
        },
        select: {
          id: true,
        },
      });

      const serializedEvent = await loadSerializedEventForResponse(event.id, data.pricingMode);
      return NextResponse.json(serializedEvent, { status: 201 });
    } catch (error) {
      if (!isMissingPricingModeColumn(error)) throw error;

      if (data.pricingMode === "FREE") {
        return NextResponse.json(
          { error: "Free events require the latest database migration. Existing paid events remain safe." },
          { status: 503 },
        );
      }

      const event = await db.event.create({
        data: {
          name: data.name,
          description: data.description,
          eventDate: new Date(data.eventDate),
          location: data.location,
          maxAttendees: data.maxAttendees,
          bankName: data.bankName,
          accountNumber: data.accountNumber,
          accountName: data.accountName,
          currency: data.currency,
          organizerId: adminId,
          flyerUrl: data.flyerUrl,
          ticketTypes: {
            create: normalizeTicketTypes(data.ticketTypes),
          },
        },
        select: {
          id: true,
        },
      });

      const serializedEvent = await loadSerializedEventForResponse(event.id, "PAID");
      return NextResponse.json(serializedEvent, { status: 201 });
    }
  } catch (error) {
    console.error("[events] POST error:", error);
    return NextResponse.json({ error: "Failed to create event" }, { status: 500 });
  }
}
