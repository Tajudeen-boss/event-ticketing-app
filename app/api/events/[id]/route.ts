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
        _count: {
          select: {
            attendees: true,
            orders: true,
          },
        },
      },
    })

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    return NextResponse.json(event)
  } catch (error) {
    console.error('[events/[id]] GET error:', error)
    return NextResponse.json({ error: 'Failed to fetch event' }, { status: 500 })
  }
}