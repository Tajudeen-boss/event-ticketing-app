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

const updateEventSchema = z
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
    flyerUrl: z.string().optional(),
    ticketTypes: z.array(ticketTypeSchema).default([]),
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

function serializeTicket(ticket: any) {
  const now = new Date();
  const isEarlyBirdActive =
    ticket.earlyBirdPrice !== null &&
    ticket.earlyBirdDeadline !== null &&
    now < new Date(ticket.earlyBirdDeadline);

  return {
    id: ticket.id,
    name: ticket.name,
    description: ticket.description,
    earlyBirdPrice: ticket.earlyBirdPrice,
    earlyBirdDeadline: ticket.earlyBirdDeadline,
    regularPrice: ticket.regularPrice,
    regularDeadline: ticket.regularDeadline,
    currentPrice: isEarlyBirdActive ? ticket.earlyBirdPrice : ticket.regularPrice,
    isEarlyBirdActive,
    quantity: ticket.quantity,
    quantitySold: ticket.quantitySold,
  };
}

function serializeEvent(event: any) {
  return {
    ...event,
    organizerName: event.admin?.name,
    organizerEmail: event.admin?.email,
    ticketTypes: event.ticketTypes.map(serializeTicket),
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

async function loadSerializedEvent(id: string, fallbackPricingMode?: "PAID" | "FREE") {
  try {
    const event = await db.event.findUnique({
      where: { id },
      select: {
        ...eventDetailSelect,
        pricingMode: true,
      },
    });

    return event ? serializeEvent(event) : null;
  } catch (error) {
    if (!isMissingPricingModeColumn(error)) throw error;

    const event = await db.event.findUnique({
      where: { id },
      select: eventDetailSelect,
    });

    return event ? serializeEvent({ ...event, pricingMode: fallbackPricingMode ?? "PAID" }) : null;
  }
}

function isMissingPricingModeColumn(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2022" &&
    String(error.meta?.column).includes("pricingMode")
  );
}

const eventDetailSelect = {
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
      id: true,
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

async function getEventForAdmin(id: string, adminId: string) {
  const event = await db.event.findUnique({
    where: { id },
    select: {
      id: true,
      organizerId: true,
    },
  });

  if (!event || event.organizerId !== adminId) {
    return null;
  }

  return event;
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json({ error: "Missing event ID" }, { status: 400 });
    }

    let event;
    try {
      event = await db.event.findUnique({
        where: { id },
        select: {
          ...eventDetailSelect,
          pricingMode: true,
        },
      });
    } catch (error) {
      if (!isMissingPricingModeColumn(error)) throw error;

      event = await db.event.findUnique({
        where: { id },
        select: eventDetailSelect,
      });

      if (event) {
        event = { ...event, pricingMode: "PAID" };
      }
    }

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    return NextResponse.json(serializeEvent(event));
  } catch (error) {
    console.error("[event] GET error:", error);
    return NextResponse.json({ error: "Failed to fetch event" }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { adminId } = await getAdminSession();

    if (!adminId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const existingEvent = await getEventForAdmin(id, adminId);

    if (!existingEvent) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    const body = await request.json();
    const validation = updateEventSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.errors[0].message },
        { status: 400 },
      );
    }

    const data = validation.data;
    try {
      const normalizedTickets =
        data.pricingMode === "PAID" ? normalizeTicketTypes(data.ticketTypes) : [];

      await db.$transaction([
        db.ticketType.deleteMany({
          where: {
            eventId: id,
          },
        }),
        db.event.update({
          where: {
            id,
          },
          data: {
            name: data.name,
            description: data.description,
            eventDate: new Date(data.eventDate),
            location: data.location,
            maxAttendees: data.maxAttendees,
            currency: data.currency,
            pricingMode: data.pricingMode,
            flyerUrl: data.flyerUrl,
            bankName: data.pricingMode === "PAID" ? data.bankName : null,
            accountNumber: data.pricingMode === "PAID" ? data.accountNumber : null,
            accountName: data.pricingMode === "PAID" ? data.accountName : null,
          },
          select: {
            id: true,
          },
        }),
        ...(normalizedTickets.length > 0
          ? [
              db.ticketType.createMany({
                data: normalizedTickets.map((ticket) => ({
                  ...ticket,
                  eventId: id,
                })),
              }),
            ]
          : []),
      ]);

      const updatedEvent = await loadSerializedEvent(id, data.pricingMode);
      return NextResponse.json(updatedEvent);
    } catch (error) {
      if (!isMissingPricingModeColumn(error)) throw error;

      if (data.pricingMode === "FREE") {
        return NextResponse.json(
          { error: "Free events require the latest database migration before they can be updated." },
          { status: 503 },
        );
      }

      const normalizedTickets = normalizeTicketTypes(data.ticketTypes);

      await db.$transaction([
        db.ticketType.deleteMany({
          where: {
            eventId: id,
          },
        }),
        db.event.update({
          where: {
            id,
          },
          data: {
            name: data.name,
            description: data.description,
            eventDate: new Date(data.eventDate),
            location: data.location,
            maxAttendees: data.maxAttendees,
            currency: data.currency,
            flyerUrl: data.flyerUrl,
            bankName: data.bankName,
            accountNumber: data.accountNumber,
            accountName: data.accountName,
          },
          select: {
            id: true,
          },
        }),
        ...(normalizedTickets.length > 0
          ? [
              db.ticketType.createMany({
                data: normalizedTickets.map((ticket) => ({
                  ...ticket,
                  eventId: id,
                })),
              }),
            ]
          : []),
      ]);

      const updatedEvent = await loadSerializedEvent(id, "PAID");
      return NextResponse.json(updatedEvent);
    }
  } catch (error) {
    console.error("[event] PUT error:", error);
    return NextResponse.json({ error: "Failed to update event" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { adminId } = await getAdminSession();

    if (!adminId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const existingEvent = await getEventForAdmin(id, adminId);

    if (!existingEvent) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    await db.event.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[event] DELETE error:", error);
    return NextResponse.json({ error: "Failed to delete event" }, { status: 500 });
  }
}
