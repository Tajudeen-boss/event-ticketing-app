import { NextRequest } from 'next/server'
import { db } from './db'

export async function isAdminAuthenticated(request: NextRequest): Promise<boolean> {
  try {
    const sessionToken = request.cookies.get('admin_session')?.value

    if (!sessionToken) {
      return false
    }

    const session = await db.adminSession.findUnique({
      where: { sessionToken },
    })

    if (!session) {
      return false
    }

    // Check if session is expired
    if (session.expiresAt < new Date()) {
      // Clean up expired session
      await db.adminSession.delete({
        where: { id: session.id },
      })
      return false
    }

    return true
  } catch (error) {
    console.error('Admin auth check error:', error)
    return false
  }
}

export async function getAdminSessionToken(request: NextRequest): Promise<string | null> {
  return request.cookies.get('admin_session')?.value || null
}
