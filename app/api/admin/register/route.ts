import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { hashPassword, setAdminSession } from "@/lib/auth";
import { z } from "zod";

const prisma = new PrismaClient();

const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain an uppercase letter")
    .regex(/[0-9]/, "Password must contain a number"),
  name: z.string().min(2, "Name must be at least 2 characters"),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = registerSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const { email, password, name } = validation.data;

    // Check if admin already exists
    const existingAdmin = await prisma.admin.findUnique({
      where: { email },
    });

    if (existingAdmin) {
      return NextResponse.json(
        { error: "Email already registered as an organizer" },
        { status: 409 }
      );
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create admin
    const admin = await prisma.admin.create({
      data: {
        email,
        name,
        passwordHash,
      },
    });

    // Set session
    await setAdminSession(admin.id, admin.email);

    return NextResponse.json(
      {
        success: true,
        message: "Admin account created successfully",
        adminId: admin.id,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[v0] Admin registration error:", error);
    return NextResponse.json(
      { error: "Failed to register admin account" },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
