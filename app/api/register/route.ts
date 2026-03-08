import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// POST register for an event
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, firstName, lastName, phoneNumber, eventId, checkOnly } = body

    if (!email || !firstName || !lastName || !phoneNumber || !eventId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Check if attendee already registered
    const existingAttendee = await db.attendee.findUnique({
      where: {
        eventId_email: {
          eventId,
          email,
        },
      },
    })

    if (existingAttendee) {
      return NextResponse.json(
        { error: 'Email already registered for this event' },
        { status: 400 }
      )
    }

    // Check if event exists and has capacity
    const event = await db.event.findUnique({
      where: { id: eventId },
      include: {
        ticketTypes: true,
        _count: {
          select: {
            attendees: true,
          },
        },
      },
    })

    if (!event) {
      return NextResponse.json(
        { error: 'Event not found' },
        { status: 404 }
      )
    }

    if (event._count.attendees >= event.maxAttendees) {
      return NextResponse.json(
        { error: 'Event is full' },
        { status: 400 }
      )
    }

    if (checkOnly) {
      return NextResponse.json(
        {
          success: true,
          message: 'Validation successful. Proceed to payment.',
        },
        { status: 200 }
      )
    }

    // Get a default ticket type if not specified
    const ticketType = body.ticketType || (event.ticketTypes.length > 0 ? event.ticketTypes[0].name : 'Regular')

    // Create attendee registration
    const attendee = await db.attendee.create({
      data: {
        email,
        firstName,
        lastName,
        phoneNumber,
        eventId,
        ticketType,
      },
    })

    return NextResponse.json(
      {
        success: true,
        attendeeId: attendee.id,
        message: 'Registration successful. Please upload your payment receipt.',
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('[register] POST error:', error)
    return NextResponse.json(
      { error: 'Failed to register' },
      { status: 500 }
    )
  }
}
