'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { LogOut, BarChart3, Calendar, Users, DollarSign, Zap } from 'lucide-react'

interface Event {
  id: string
  name: string
  description?: string
  eventDate: string
  location: string
  organizerName: string
  organizerEmail: string
  currency: string
  maxAttendees: number
  flyerUrl?: string
  ticketTypes?: TicketType[]
  _count?: {
    attendees: number
    orders: number
  }
}

interface TicketType {
  id: string
  name: string
  earlyBirdPrice?: number | null
  earlyBirdDeadline?: string | null
  regularPrice: number
  regularDeadline?: string | null
  quantity: number | null
  quantitySold: number
}

interface AdminDashboardProps {
  onLogout: () => void
  eventId?: string | null
}

export function AdminDashboard({ onLogout, eventId }: AdminDashboardProps) {
  const [events, setEvents] = useState<Event[]>([])
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    fetchEvents()
  }, [])

  const fetchEvents = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/events', {
        credentials: 'include',
      })
      if (!response.ok) throw new Error('Failed to fetch events')
      const data = await response.json()
      setEvents(data)

      // Auto-select event if eventId is provided
      if (eventId && data.length > 0) {
        const event = data.find((e: Event) => e.id === eventId)
        if (event) setSelectedEvent(event)
      } else if (data.length > 0) {
        setSelectedEvent(data[0])
      }
    } catch (error) {
      console.error('Fetch error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const filteredEvents = events.filter((e) =>
    `${e.name} ${e.location} ${e.organizerName}`.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-0 mb-6 sm:mb-8">
          <div>
            <h1 className="text-2xl xs:text-3xl sm:text-4xl font-bold text-foreground">Event Management</h1>
            <p className="text-xs xs:text-sm text-muted-foreground mt-1">Manage your events and ticket sales</p>
          </div>
          <Button variant="outline" onClick={onLogout} className="w-full sm:w-auto text-xs sm:text-sm">
            <LogOut className="mr-2 h-3 w-3 sm:h-4 sm:w-4" />
            Logout
          </Button>
        </div>

        {isLoading ? (
          <Card className="bg-card border-border">
            <CardContent className="flex items-center justify-center py-8 sm:py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 sm:h-12 w-8 sm:w-12 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-xs sm:text-sm text-muted-foreground">Loading events...</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Events List */}
            <div className="lg:col-span-1">
              <Card className="bg-card border-border sticky top-4">
                <CardHeader>
                  <CardTitle className="text-base sm:text-lg">Your Events</CardTitle>
                  <CardDescription className="text-xs sm:text-sm">
                    {events.length} {events.length === 1 ? 'event' : 'events'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Input
                    placeholder="Search events..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="bg-background border-border text-foreground text-sm"
                  />
                  <div className="space-y-2 mt-4 max-h-96 overflow-y-auto">
                    {filteredEvents.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-4">
                        No events found
                      </p>
                    ) : (
                      filteredEvents.map((event) => (
                        <button
                          key={event.id}
                          onClick={() => setSelectedEvent(event)}
                          className={`w-full text-left p-2 sm:p-3 rounded-lg border transition-colors ${
                            selectedEvent?.id === event.id
                              ? 'bg-primary/10 border-primary'
                              : 'border-border hover:bg-card/50'
                          }`}
                        >
                          <p className="font-medium text-xs sm:text-sm text-foreground line-clamp-1">
                            {event.name}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(event.eventDate).toLocaleDateString()}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Event Details */}
            <div className="lg:col-span-2">
              {selectedEvent ? (
                <div className="space-y-4 sm:space-y-6">
                  {/* Event Header */}
                  <Card className="bg-card border-border">
                    <CardHeader>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-lg sm:text-2xl text-balance">{selectedEvent.name}</CardTitle>
                          <CardDescription className="text-xs sm:text-sm mt-2">
                            {selectedEvent.location}
                          </CardDescription>
                        </div>
                        {selectedEvent.flyerUrl && (
                          <img
                            src={selectedEvent.flyerUrl}
                            alt={selectedEvent.name}
                            className="w-20 sm:w-24 h-20 sm:h-24 rounded-lg object-cover flex-shrink-0"
                          />
                        )}
                      </div>
                    </CardHeader>
                  </Card>

                  {/* Stats */}
                  <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                    <Card className="bg-card border-border">
                      <CardContent className="pt-3 sm:pt-6">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <div className="p-1.5 sm:p-2 bg-primary/10 rounded-lg flex-shrink-0">
                            <Users className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm text-muted-foreground">Registrations</p>
                            <p className="text-lg sm:text-2xl font-bold text-foreground">
                              {selectedEvent._count?.attendees || 0}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="bg-card border-border">
                      <CardContent className="pt-3 sm:pt-6">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <div className="p-1.5 sm:p-2 bg-primary/10 rounded-lg flex-shrink-0">
                            <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm text-muted-foreground">Orders</p>
                            <p className="text-lg sm:text-2xl font-bold text-foreground">
                              {selectedEvent._count?.orders || 0}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="bg-card border-border">
                      <CardContent className="pt-3 sm:pt-6">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <div className="p-1.5 sm:p-2 bg-primary/10 rounded-lg flex-shrink-0">
                            <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm text-muted-foreground">Event Date</p>
                            <p className="text-sm sm:text-lg font-bold text-foreground">
                              {new Date(selectedEvent.eventDate).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="bg-card border-border">
                      <CardContent className="pt-3 sm:pt-6">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <div className="p-1.5 sm:p-2 bg-primary/10 rounded-lg flex-shrink-0">
                            <Zap className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm text-muted-foreground">Capacity</p>
                            <p className="text-sm sm:text-lg font-bold text-foreground">
                              {selectedEvent.maxAttendees} seats
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Ticket Types */}
                  {selectedEvent.ticketTypes && selectedEvent.ticketTypes.length > 0 && (
                    <Card className="bg-card border-border">
                      <CardHeader>
                        <CardTitle className="text-lg">Ticket Types</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          {selectedEvent.ticketTypes.map((ticket) => (
                            <div
                              key={ticket.id}
                              className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                            >
                              <div className="flex-1">
                                <p className="font-medium text-foreground">{ticket.name}</p>
                                <p className="text-sm text-muted-foreground">
                                  {ticket.quantitySold}/{ticket.quantity || '∞'} sold
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="font-bold text-foreground">
                                  {selectedEvent.currency} {ticket.regularPrice.toFixed(2)}
                                  {ticket.earlyBirdPrice && (
                                    <span className="text-xs text-primary ml-2">
                                      (EB: {selectedEvent.currency} {ticket.earlyBirdPrice.toFixed(2)})
                                    </span>
                                  )}
                                </p>
                                {ticket.quantity && (
                                  <div className="w-24 h-2 bg-border rounded-full mt-1 overflow-hidden ml-auto">
                                    <div
                                      className="h-full bg-primary"
                                      style={{
                                        width: `${(ticket.quantitySold / ticket.quantity) * 100}%`,
                                      }}
                                    ></div>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Organizer Info */}
                  <Card className="bg-card border-border">
                    <CardHeader>
                      <CardTitle className="text-lg">Organizer Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div>
                        <p className="text-sm text-muted-foreground">Name</p>
                        <p className="text-foreground font-medium">{selectedEvent.organizerName}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Email</p>
                        <p className="text-foreground font-medium">{selectedEvent.organizerEmail}</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <Card className="bg-card border-border">
                  <CardContent className="flex items-center justify-center py-16">
                    <div className="text-center">
                      <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                      <p className="text-muted-foreground">Select an event to view details</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
