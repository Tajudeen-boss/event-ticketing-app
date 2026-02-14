'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { AdminDashboard } from '@/components/AdminDashboard'

export default function AdminPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const eventId = searchParams.get('event')

  useEffect(() => {
    // Check if authenticated by trying to fetch events
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/events', {
          method: 'GET',
          credentials: 'include',
        })
        if (response.ok) {
          setIsAuthenticated(true)
        } else {
          router.push('/admin/login' + (eventId ? `?event=${eventId}` : ''))
        }
      } catch (error) {
        router.push('/admin/login' + (eventId ? `?event=${eventId}` : ''))
      } finally {
        setIsLoading(false)
      }
    }
    checkAuth()
  }, [eventId, router])

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' })
    } catch (error) {
      console.error('Logout error:', error)
    }
    router.push('/')
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return isAuthenticated ? (
    <AdminDashboard onLogout={handleLogout} eventId={eventId} />
  ) : null
}
