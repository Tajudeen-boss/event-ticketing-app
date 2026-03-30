'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CalendarDays, MapPin, Pencil, Plus, Ticket, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface Event {
  id: string
  name: string
  description?: string
  eventDate: string
  location: string
  pricingMode: 'PAID' | 'FREE'
  currency: string
  startingPrice: number
  maxAttendees: number
  flyerUrl?: string
  _count?: {
    attendees: number
    orders: number
  }
}

interface Admin {
  id: string
  name: string
  email: string
}

export default function AdminPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [isDeleting, setIsDeleting] = useState<string | null>(null)
  const [admin, setAdmin] = useState<Admin | null>(null)
  const [adminEvents, setAdminEvents] = useState<Event[]>([])

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const response = await fetch('/api/admin/session', { method: 'GET' })
      if (!response.ok) {
        router.push('/admin/login')
        return
      }

      const adminData = await response.json()
      setAdmin(adminData)

      const eventsResponse = await fetch('/api/events?scope=mine&includePast=true')
      if (!eventsResponse.ok) throw new Error('Failed to load events')
      const myEvents = await eventsResponse.json()
      setAdminEvents(myEvents)
    } catch (error) {
      console.error('[admin] Auth check error:', error)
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
      console.error('[admin] Logout error:', error)
    }
  }

  const handleDelete = async (eventId: string) => {
    const confirmed = window.confirm('Delete this event permanently? This will also remove registrations tied to it.')
    if (!confirmed) return

    try {
      setIsDeleting(eventId)
      const response = await fetch(`/api/events/${eventId}`, { method: 'DELETE' })
      const data = await response.json()

      if (!response.ok) {
        toast.error(data.error || 'Failed to delete event')
        return
      }

      setAdminEvents((prev) => prev.filter((event) => event.id !== eventId))
      toast.success('Event deleted')
    } catch (error) {
      console.error('[admin] Delete error:', error)
      toast.error('Unable to delete event right now')
    } finally {
      setIsDeleting(null)
    }
  }

  const totalRegistrations = adminEvents.reduce((sum, event) => sum + (event._count?.attendees || 0), 0)
  const totalPaidEvents = adminEvents.filter((event) => event.pricingMode === 'PAID').length

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-primary" />
          <p className="text-muted-foreground">Loading organizer workspace...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(31,176,113,0.12),transparent_35%),linear-gradient(180deg,#f7fbf8,#f1f5f2)]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8 rounded-3xl border border-border/70 bg-background/85 p-6 shadow-sm backdrop-blur">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5 text-primary">
                Organizer Dashboard
              </Badge>
              <div>
                <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">Manage your events with confidence</h1>
                <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
                  Create, edit, delete, and monitor both paid and free events from one clean workspace.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button onClick={() => router.push('/create-event')}>
                <Plus className="mr-2 h-4 w-4" />
                Create Event
              </Button>
              <Button variant="outline" onClick={handleLogout}>
                Logout
              </Button>
            </div>
          </div>

          {admin && (
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <Card className="border-border/70 bg-muted/30">
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground">Organizer</p>
                  <p className="mt-1 font-medium text-foreground">{admin.name}</p>
                  <p className="text-sm text-muted-foreground">{admin.email}</p>
                </CardContent>
              </Card>
              <Card className="border-border/70 bg-muted/30">
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground">Events created</p>
                  <p className="mt-1 text-3xl font-semibold text-foreground">{adminEvents.length}</p>
                </CardContent>
              </Card>
              <Card className="border-border/70 bg-muted/30">
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground">Total registrations</p>
                  <p className="mt-1 text-3xl font-semibold text-foreground">{totalRegistrations}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{totalPaidEvents} paid events in your catalog</p>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {adminEvents.length === 0 ? (
          <Card className="border-border/70 bg-background/90 text-center shadow-sm">
            <CardContent className="py-16">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Ticket className="h-6 w-6" />
              </div>
              <h2 className="text-2xl font-semibold text-foreground">No events yet</h2>
              <p className="mx-auto mt-2 max-w-md text-muted-foreground">
                Start with a free RSVP event or a paid ticketed experience. You can edit and manage everything later.
              </p>
              <Button className="mt-6" onClick={() => router.push('/create-event')}>
                <Plus className="mr-2 h-4 w-4" />
                Create Your First Event
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {adminEvents.map((event) => (
              <Card key={event.id} className="overflow-hidden border-border/70 bg-background/90 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                <div className="relative h-52 overflow-hidden bg-muted">
                  {event.flyerUrl ? (
                    <img src={event.flyerUrl} alt={event.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-[linear-gradient(135deg,rgba(31,176,113,0.18),rgba(17,94,89,0.08))]">
                      <Ticket className="h-10 w-10 text-primary" />
                    </div>
                  )}
                  <div className="absolute left-4 top-4 flex gap-2">
                    <Badge className={event.pricingMode === 'FREE' ? 'bg-emerald-600 text-white' : ''}>
                      {event.pricingMode === 'FREE' ? 'Free Event' : 'Paid Event'}
                    </Badge>
                  </div>
                </div>

                <CardHeader>
                  <CardTitle className="line-clamp-2 text-2xl">{event.name}</CardTitle>
                  <CardDescription className="line-clamp-2 min-h-[40px]">
                    {event.description || 'Create a stronger description here so attendees immediately understand the experience.'}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-5">
                  <div className="space-y-3 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-primary" />
                      <span>{new Date(event.eventDate).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-primary" />
                      <span>{event.location}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-primary" />
                      <span>{event._count?.attendees || 0} registrations so far</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-2xl bg-muted/40 px-4 py-3">
                    <div>
                      <p className="text-sm text-muted-foreground">Starting price</p>
                      <p className="font-semibold text-foreground">
                        {event.pricingMode === 'FREE' ? 'Free' : `${event.currency} ${event.startingPrice.toFixed(2)}`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">Capacity</p>
                      <p className="font-semibold text-foreground">{event.maxAttendees}</p>
                    </div>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <Button onClick={() => router.push(`/admin/dashboard?event=${event.id}`)}>Manage</Button>
                    <Button variant="outline" onClick={() => router.push(`/create-event?eventId=${event.id}`)}>
                      <Pencil className="mr-2 h-4 w-4" />
                      Edit
                    </Button>
                  </div>

                  <Button
                    variant="ghost"
                    className="w-full justify-center text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => handleDelete(event.id)}
                    disabled={isDeleting === event.id}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    {isDeleting === event.id ? 'Deleting...' : 'Delete Event'}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
