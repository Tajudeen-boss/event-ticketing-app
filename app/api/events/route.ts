import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET all events
export async function GET() {
  try {
    const events = await db.event.findMany({
      where: {
        date: {
          gte: new Date(),
        },
      },
      orderBy: {
        date: 'asc',
      },
      include: {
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

// POST create a new event (admin only)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, description, date, location, maxAttendees, ticketPrice } = body

    if (!name || !date || !location || maxAttendees === undefined || ticketPrice === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const event = await db.event.create({
      data: {
        name,
        description,
        date: new Date(date),
        location,
        maxAttendees,
        ticketPrice,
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
