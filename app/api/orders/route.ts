import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      eventId,
      firstName,
      lastName,
      attendeeEmail,
      attendeePhone,
      selectedTickets,
      totalPrice,
      currency,
    } = body

    if (!eventId || !firstName || !lastName || !attendeeEmail || !selectedTickets) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Calculate total tickets and validate
    const ticketEntries = Object.entries(selectedTickets)
    let totalTickets = 0
    for (const [ticketTypeId, quantity] of ticketEntries) {
      if (typeof quantity === 'number' && quantity > 0) {
        totalTickets += quantity
      }
    }

    if (totalTickets === 0) {
      return NextResponse.json(
        { error: 'No tickets selected' },
        { status: 400 }
      )
    }

    // Verify event exists
    const event = await db.event.findUnique({
      where: { id: eventId },
      include: { ticketTypes: true },
    })

    if (!event) {
      return NextResponse.json(
        { error: 'Event not found' },
        { status: 404 }
      )
    }

    // Create order
    const order = await db.order.create({
      data: {
        eventId,
        attendeeEmail,
        attendeePhone,
        ticketTypeId: Object.keys(selectedTickets)[0],
        quantity: totalTickets,
        totalPrice: totalPrice || 0,
        currency: currency || 'USD',
        orderStatus: 'PENDING',
        paymentStatus: 'UNPAID',
      },
    })

    // Create attendee record for each selected ticket type
    for (const [ticketTypeId, quantity] of ticketEntries) {
      if (typeof quantity === 'number' && quantity > 0) {
        const ticketType = event.ticketTypes.find((t) => t.id === ticketTypeId)
        if (ticketType) {
          for (let i = 0; i < quantity; i++) {
            await db.attendee.create({
              data: {
                email: attendeeEmail,
                firstName,
                lastName,
                phoneNumber: attendeePhone,
                eventId,
                ticketType: ticketType.name,
              },
            })
          }

          // Update ticket type quantities
          await db.ticketType.update({
            where: { id: ticketTypeId },
            data: {
              quantitySold: {
                increment: quantity,
              },
            },
          })
        }
      }
    }

    return NextResponse.json(order, { status: 201 })
  } catch (error) {
    console.error('[orders] POST error:', error)
    return NextResponse.json(
      { error: 'Failed to create order' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const eventId = request.nextUrl.searchParams.get('eventId')

    const orders = await db.order.findMany({
      where: eventId ? { eventId } : {},
      include: {
        event: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return NextResponse.json(orders)
  } catch (error) {
    console.error('[orders] GET error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch orders' },
      { status: 500 }
    )
  }
}
