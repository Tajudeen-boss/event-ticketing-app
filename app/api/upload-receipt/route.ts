import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    const attendeeId = formData.get('attendeeId') as string

    if (!file || !attendeeId) {
      return NextResponse.json(
        { error: 'Missing file or attendeeId' },
        { status: 400 }
      )
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Only PDF, JPG, and PNG are allowed' },
        { status: 400 }
      )
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File size exceeds 5MB limit' },
        { status: 400 }
      )
    }

    // Check if attendee exists
    const attendee = await db.attendee.findUnique({
      where: { id: attendeeId },
    })

    if (!attendee) {
      return NextResponse.json(
        { error: 'Attendee not found' },
        { status: 404 }
      )
    }

    // Generate filename with timestamp
    const timestamp = Date.now()
    const fileName = `receipt_${attendeeId}_${timestamp}${getFileExtension(file.name)}`
    const uploadDir = join(process.cwd(), 'public', 'receipts')
    
    // Create directory if it doesn't exist
    try {
      await mkdir(uploadDir, { recursive: true })
    } catch (err) {
      // Directory might already exist
    }

    const filePath = join(uploadDir, fileName)
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // Save file
    await writeFile(filePath, buffer)

    // Update attendee with receipt info
    await db.attendee.update({
      where: { id: attendeeId },
      data: {
        receiptUrl: `/receipts/${fileName}`,
        receiptFileName: fileName,
      },
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Receipt uploaded successfully. Awaiting admin verification.',
        receiptUrl: `/receipts/${fileName}`,
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('[upload-receipt] error:', error)
    return NextResponse.json(
      { error: 'Failed to upload receipt' },
      { status: 500 }
    )
  }
}

function getFileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.')
  return lastDot > 0 ? filename.substring(lastDot) : ''
}
