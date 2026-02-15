import bcryptjs from "bcryptjs";
import { cookies } from "next/headers";

const ADMIN_SESSION_KEY = "admin_session";
const ADMIN_EMAIL_KEY = "admin_email";

// Hash password
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcryptjs.genSalt(10);
  return bcryptjs.hash(password, salt);
}

// Verify password
export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcryptjs.compare(password, hash);
}

// Set admin session
export async function setAdminSession(adminId: string, email: string) {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_KEY, adminId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
  cookieStore.set(ADMIN_EMAIL_KEY, email, {
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

// Get admin session
export async function getAdminSession(): Promise<{
  adminId: string | null;
  email: string | null;
}> {
  const cookieStore = await cookies();
  const adminId = cookieStore.get(ADMIN_SESSION_KEY)?.value;
  const email = cookieStore.get(ADMIN_EMAIL_KEY)?.value;
  return { adminId: adminId || null, email: email || null };
}

// Clear admin session
export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_KEY);
  cookieStore.delete(ADMIN_EMAIL_KEY);
}
