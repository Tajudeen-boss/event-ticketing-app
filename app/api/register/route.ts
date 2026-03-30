import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { db } from '@/lib/db'

function isMissingPricingModeColumn(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2022' &&
    String(error.meta?.column).includes('pricingMode')
  )
}

// POST register for an event
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, firstName, lastName, phoneNumber, eventId, checkOnly, ticketType } = body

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
    let event
    try {
      event = await db.event.findUnique({
        where: { id: eventId },
        select: {
          id: true,
          maxAttendees: true,
          pricingMode: true,
          ticketTypes: true,
          _count: {
            select: {
              attendees: true,
            },
          },
        },
      })
    } catch (error) {
      if (!isMissingPricingModeColumn(error)) throw error

      event = await db.event.findUnique({
        where: { id: eventId },
        select: {
          id: true,
          maxAttendees: true,
          ticketTypes: true,
          _count: {
            select: {
              attendees: true,
            },
          },
        },
      })

      if (event) {
        event = { ...event, pricingMode: 'PAID' }
      }
    }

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
          pricingMode: event.pricingMode,
          message:
            event.pricingMode === 'FREE'
              ? 'Validation successful. You can complete registration now.'
              : 'Validation successful. Proceed to payment.',
        },
        { status: 200 }
      )
    }

    const resolvedTicketType =
      ticketType ||
      (event.pricingMode === 'FREE'
        ? 'General Admission'
        : event.ticketTypes.length > 0
          ? event.ticketTypes[0].name
          : 'Regular')

    // Create attendee registration
    const attendee = await db.attendee.create({
      data: {
        email,
        firstName,
        lastName,
        phoneNumber,
        eventId,
        ticketType: resolvedTicketType,
        status: event.pricingMode === 'FREE' ? 'APPROVED' : 'PENDING',
      },
    })

    return NextResponse.json(
      {
        success: true,
        attendeeId: attendee.id,
        message:
          event.pricingMode === 'FREE'
            ? 'Registration successful. Your seat has been reserved.'
            : 'Registration successful. Please upload your payment receipt.',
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
