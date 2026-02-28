export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { isAdminAuthenticated } from '@/lib/admin-auth'
import { Prisma } from '@prisma/client'

/**
 * GET /api/admin/attendees
 * Fetch attendees with optional filters
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await isAdminAuthenticated(request)

    if (!admin) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const eventId = searchParams.get('eventId')
    const status = searchParams.get('status')

    const whereClause: Prisma.AttendeeWhereInput = {}

    if (eventId) {
      whereClause.eventId = eventId
    }

    if (status === 'pending') {
      whereClause.isVerified = false
      whereClause.receiptUrl = { not: null }
    }

    if (status === 'verified') {
      whereClause.isVerified = true
    }

    const attendees = await db.attendee.findMany({
      where: whereClause,
      include: {
        event: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return NextResponse.json(attendees)

  } catch (error) {
    console.error('[admin attendees] GET error:', error)

    return NextResponse.json(
      { error: 'Failed to fetch attendees' },
      { status: 500 }
    )
  }
}


/**
 * PATCH /api/admin/attendees
 * Verify or reject attendee
 */
export async function PATCH(request: NextRequest) {
  try {
    const admin = await isAdminAuthenticated(request)

    if (!admin) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { attendeeId, isVerified, verificationNotes } = body as {
      attendeeId: string
      isVerified: boolean
      verificationNotes?: string
    }

    if (!attendeeId) {
      return NextResponse.json(
        { error: 'attendeeId required' },
        { status: 400 }
      )
    }

    const attendee = await db.attendee.update({
      where: { id: attendeeId },
      data: {
        isVerified,
        verifiedAt: isVerified ? new Date() : null,
        verificationNotes,
      },
    })

    // ✅ Audit log (adminEmail REQUIRED)
    await db.auditLog.create({
      data: {
        action: isVerified ? 'VERIFY' : 'REJECT',
        adminEmail: admin.email, // ← FIXED
        attendeeId: attendee.id,
        attendeeEmail: attendee.email,
        eventId: attendee.eventId,
        details: verificationNotes ?? null,
      },
    })

    return NextResponse.json(attendee)

  } catch (error) {
    console.error('[admin attendees] PATCH error:', error)

    return NextResponse.json(
      { error: 'Failed to update attendee' },
      { status: 500 }
    )
  }
}