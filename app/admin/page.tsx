'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { LogOut, Plus } from 'lucide-react'

interface Event {
  id: string
  name: string
  eventDate: string
  location: string
}

interface Admin {
  id: string
  name: string
  email: string
}

export default function AdminPage() {
  const router = useRouter()
  const [eventId, setEventId] = useState<string | null>(null)

useEffect(() => {
  if (typeof window === 'undefined') return
  const params = new URLSearchParams(window.location.search)
  const id = params.get('event')
  if (!id) {
    router.push('/admin')
    return
  }
  setEventId(id)
}, [router])

  const [isLoading, setIsLoading] = useState(true)
  const [admin, setAdmin] = useState<Admin | null>(null)
  const [adminEvents, setAdminEvents] = useState<Event[]>([])

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      // Check admin session
      const response = await fetch('/api/admin/session', { method: 'GET' })
      
      if (!response.ok) {
        router.push('/admin/login')
        return
      }

      const adminData = await response.json()
      setAdmin(adminData)

      // Fetch admin's events
      const eventsResponse = await fetch('/api/events')
      if (eventsResponse.ok) {
        const allEvents = await eventsResponse.json()
        // Filter events created by this admin
        const myEvents = allEvents.filter((e: any) => e.organizerId === adminData.id)
        setAdminEvents(myEvents)
      }
    } catch (error) {
      console.error('[v0] Auth check error:', error)
      router.push('/admin/login')
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' })
      toast.success('Logged out successfully')
      router.push('/admin/login')
    } catch (error) {
      console.error('[v0] Logout error:', error)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">Organizer Dashboard</h1>
            {admin && (
              <p className="text-muted-foreground">
                Welcome, <strong>{admin.name}</strong>
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Button onClick={() => router.push('/create-event')}>
              <Plus className="h-4 w-4 mr-2" />
              Create Event
            </Button>
            <Button
              variant="outline"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>

        {/* Events List */}
        <div>
          <h2 className="text-2xl font-semibold mb-4">Your Events</h2>
          {adminEvents.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center">
                <p className="text-muted-foreground mb-4">
                  You haven't created any events yet
                </p>
                <Button onClick={() => router.push('/create-event')}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Event
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {adminEvents.map((event) => (
                <Card
                  key={event.id}
                  className="cursor-pointer hover:shadow-md transition"
                  onClick={() => router.push(`/admin/dashboard?event=${event.id}`)}
                >
                  <CardHeader>
                    <CardTitle>{event.name}</CardTitle>
                    <CardDescription>{event.location}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      {new Date(event.eventDate).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                    <Button
                      className="mt-4 w-full"
                      onClick={(e) => {
                        e.stopPropagation()
                        router.push(`/admin/dashboard?event=${event.id}`)
                      }}
                    >
                      Manage Event
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
