import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getAdminSession } from "@/lib/auth";

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    // Check admin session
    const { adminId } = await getAdminSession();

    if (!adminId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const eventId = searchParams.get("eventId");
    const status = searchParams.get("status"); // PENDING, APPROVED, REJECTED

    if (!eventId) {
      return NextResponse.json(
        { error: "Event ID is required" },
        { status: 400 }
      );
    }

    // Verify event belongs to admin
    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event || event.organizerId !== adminId) {
      return NextResponse.json(
        { error: "Unauthorized to view registrations for this event" },
        { status: 403 }
      );
    }

    // Build where clause
    let whereClause: any = { eventId };
    if (status) {
      whereClause.status = status;
    }

    // Get registrations
    const registrations = await prisma.attendee.findMany({
      where: whereClause,
      orderBy: {
        createdAt: "desc",
      },
    });

    // Calculate statistics
    const stats = {
      total: registrations.length,
      pending: registrations.filter((r) => r.status === "PENDING").length,
      approved: registrations.filter((r) => r.status === "APPROVED").length,
      rejected: registrations.filter((r) => r.status === "REJECTED").length,
      checkedIn: registrations.filter((r) => r.checkedIn).length,
    };

    return NextResponse.json(
      {
        registrations,
        stats,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[v0] Registrations error:", error);
    return NextResponse.json(
      { error: "Failed to fetch registrations" },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
