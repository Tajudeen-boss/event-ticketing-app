import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params
    const id = params.id

    if (!id) {
      return NextResponse.json({ error: 'Missing event ID' }, { status: 400 })
    }

    const event = await db.event.findUnique({
      where: { id },
      include: {
        ticketTypes: true,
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
          },
        },
      },
    })

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    // Add compatibility for EventDetailPage
    const transformedEvent = {
      ...event,
      organizerName: event.admin.name,
      organizerEmail: event.admin.email,
    }

    return NextResponse.json(transformedEvent)
  } catch (error) {
    console.error('[v0] Event details error:', error)
    return NextResponse.json({ error: 'Failed to fetch event' }, { status: 500 })
  }
}
