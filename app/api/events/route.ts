import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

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
        _count: {
          select: {
            attendees: true,
          },
        },
      },
    })

    return NextResponse.json(events)
  } catch (error) {
    console.error('[events] GET error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch events' },
      { status: 500 }
    )
  }
}

// POST create a new event
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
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
      organizerId,
      organizerEmail,
      organizerName,
      ticketTypes,
      flyerUrl,
    } = body

    if (!name || !eventDate || !location || !organizerEmail || !organizerName) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const event = await db.event.create({
      data: {
        name,
        description,
        eventDate: new Date(eventDate),
        location,
        maxAttendees: maxAttendees || 1000,
        earlyBirdPrice: earlyBirdPrice || 0,
        regularPrice: regularPrice || 0,
        earlyBirdDeadline: new Date(earlyBirdDeadline),
        currency: currency || 'USD',
        organizerId: organizerId || 'org_' + Date.now(),
        organizerEmail,
        organizerName,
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
    console.error('[events] POST error:', error)
    return NextResponse.json(
      { error: 'Failed to create event' },
      { status: 500 }
    )
  }
}
