import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAdminSession } from '@/lib/auth'
import { z } from 'zod'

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
        eventDate: 'asc',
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
    })

    // Add compatibility for EventSelector
    const transformedEvents = events.map(event => {
      const isEarlyBird = new Date() < new Date(event.earlyBirdDeadline)
      const ticketPrice = event.ticketTypes.length > 0
        ? event.ticketTypes[0].price
        : (isEarlyBird ? event.earlyBirdPrice : event.regularPrice)

      return {
        ...event,
        date: event.eventDate, // for compatibility
        ticketPrice
      }
    })

    return NextResponse.json(transformedEvents)
  } catch (error) {
    console.error('[v0] Events GET error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch events' },
      { status: 500 }
    )
  }
}

const createEventSchema = z.object({
  name: z.string().min(1, 'Event name is required'),
  description: z.string().optional(),
  eventDate: z.string(),
  location: z.string().min(1, 'Location is required'),
  maxAttendees: z.number().optional(),
  earlyBirdPrice: z.number(),
  regularPrice: z.number(),
  earlyBirdDeadline: z.string(),
  currency: z.string().default('USD'),
  ticketTypes: z.array(z.object({
    name: z.string(),
    price: z.number(),
    quantity: z.number(),
    description: z.string().optional(),
  })).optional(),
  flyerUrl: z.string().optional(),
})

// POST create a new event
export async function POST(request: NextRequest) {
  try {
    // Check if user is authenticated
    const { adminId } = await getAdminSession()

    if (!adminId) {
      return NextResponse.json(
        { error: 'Unauthorized. Please login as an organizer.' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const validation = createEventSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.errors[0].message },
        { status: 400 }
      )
    }

    const {
      name,
      description,
      eventDate,
      location,
      maxAttendees,
      earlyBirdPrice,
      regularPrice,
      earlyBirdDeadline,
      currency,
      ticketTypes,
      flyerUrl,
    } = validation.data

    // Get admin details
    const admin = await db.admin.findUnique({
      where: { id: adminId },
    })

    if (!admin) {
      return NextResponse.json(
        { error: 'Admin not found' },
        { status: 404 }
      )
    }

    // Create event
    const event = await db.event.create({
      data: {
        name,
        description,
        eventDate: new Date(eventDate),
        location,
        maxAttendees: maxAttendees || 1000,
        earlyBirdPrice,
        regularPrice,
        earlyBirdDeadline: new Date(earlyBirdDeadline),
        currency,
        organizerId: adminId,
        flyerUrl,
        ticketTypes: {
          create: ticketTypes || [],
        },
      },
      include: {
        ticketTypes: true,
      },
    })

    return NextResponse.json(event, { status: 201 })
  } catch (error) {
    console.error('[v0] Events POST error:', error)
    return NextResponse.json(
      { error: 'Failed to create event' },
      { status: 500 }
    )
  }
}
