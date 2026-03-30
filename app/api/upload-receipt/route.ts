import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import cloudinary from "@/lib/cloudinary";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const registrationDataStr = formData.get("registrationData") as string;
    const eventId = formData.get("eventId") as string;
    const ticketType = (formData.get("ticketType") as string) || "Regular";

    if (!file || !registrationDataStr || !eventId) {
      return NextResponse.json(
        { error: "Missing file, registration data, or eventId" },
        { status: 400 }
      );
    }

    const registrationData = JSON.parse(registrationDataStr);
    const { email, firstName, lastName, phoneNumber } = registrationData;

    // Validate registration fields
    if (!email || !firstName || !lastName || !phoneNumber) {
      return NextResponse.json(
        { error: "Missing registration details" },
        { status: 400 }
      );
    }

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid file type. Only PDF, JPG, and PNG are allowed" },
        { status: 400 }
      );
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File size exceeds 5MB limit" },
        { status: 400 }
      );
    }

    // Check if attendee already registered
    const existingAttendee = await db.attendee.findUnique({
      where: {
        eventId_email: {
          eventId,
          email,
        },
      },
    });

    if (existingAttendee) {
      return NextResponse.json(
        { error: "Email already registered for this event" },
        { status: 400 }
      );
    }

    // Check if event exists and has capacity
    const event = await db.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        maxAttendees: true,
        _count: {
          select: {
            attendees: true,
          },
        },
      },
    });

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    if (event._count.attendees >= event.maxAttendees) {
      return NextResponse.json({ error: "Event is full" }, { status: 400 });
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Upload to Cloudinary
    const uploadResult: any = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            folder: "event-receipts",
            resource_type: "auto", // handles pdf + images
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        )
        .end(buffer);
    });

    // Create attendee and save URL in database in one go
    const attendee = await db.attendee.create({
      data: {
        email,
        firstName,
        lastName,
        phoneNumber,
        eventId,
        ticketType,
        receiptUrl: uploadResult.secure_url,
        receiptFileName: uploadResult.public_id,
        status: "PENDING",
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Registration successful! Awaiting payment verification.",
        attendeeId: attendee.id,
        receiptUrl: uploadResult.secure_url,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[upload-receipt] error:", error);
    return NextResponse.json(
      { error: "Failed to upload receipt and register" },
      { status: 500 }
    );
  }
}
