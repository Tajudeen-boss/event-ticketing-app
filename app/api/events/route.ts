import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { getAdminSession } from '@/lib/auth'
import { z } from 'zod'

const prisma = new PrismaClient()

// GET all events
export async function GET() {
  try {
    const events = await prisma.event.findMany({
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

    return NextResponse.json(events)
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
    const admin = await prisma.admin.findUnique({
      where: { id: adminId },
    })

    if (!admin) {
      return NextResponse.json(
        { error: 'Admin not found' },
        { status: 404 }
      )
    }

    // Create event
    const event = await prisma.event.create({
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
  } finally {
    await prisma.$disconnect()
  }
}
