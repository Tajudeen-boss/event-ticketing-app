import { NextRequest } from 'next/server'
import { db } from './db'

export type AdminIdentity = {
  email: string
}

export async function isAdminAuthenticated(
  request: NextRequest
): Promise<AdminIdentity | null> {
  try {
    const sessionToken = request.cookies.get('admin_session')?.value

    if (!sessionToken) {
      return null
    }

    const session = await db.adminSession.findUnique({
      where: { sessionToken },
    })

    if (!session) {
      return null
    }

    // Session expired
    if (session.expiresAt < new Date()) {
      await db.adminSession.delete({
        where: { id: session.id },
      })
      return null
    }

    // ✅ Return admin identity instead of boolean
    return {
      email: session.adminEmail,
    }

  } catch (error) {
    console.error('Admin auth check error:', error)
    return null
  }
}

export async function getAdminSessionToken(
  request: NextRequest
): Promise<string | null> {
  return request.cookies.get('admin_session')?.value || null
}