'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Calendar, MapPin, Users, Ticket } from 'lucide-react'

interface TicketType {
  id: string
  name: string
  earlyBirdPrice?: number | null
  earlyBirdDeadline?: string | null
  regularPrice: number
  currentPrice: number
  isEarlyBirdActive: boolean
}

interface Event {
  id: string
  name: string
  description?: string
  eventDate: string
  location: string
  currency: string
  maxAttendees: number
  ticketTypes: TicketType[]
}

export default function HomePage() {
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await fetch('/api/events')
        if (response.ok) {
          const data = await response.json()
          setEvents(data)
        }
      } catch (error) {
        console.error('Failed to fetch events:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchEvents()
  }, [])

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="border-b border-border bg-gradient-to-br from-card to-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-20 md:py-28">
          <div className="space-y-4 sm:space-y-6">
            <Badge variant="outline" className="w-fit text-xs sm:text-sm">
              Professional Event Management
            </Badge>
            <div>
              <h1 className="text-3xl xs:text-4xl sm:text-5xl md:text-6xl font-bold text-foreground text-balance mb-3 sm:mb-4">
                Discover & Book Events
              </h1>
              <p className="text-sm xs:text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl">
                Browse amazing events with multiple ticket tiers. Create your own event and start selling tickets instantly.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 pt-2 sm:pt-4">
              <Button asChild size="sm" className="w-full sm:w-fit">
                <Link href="/create-event">Create Event</Link>
              </Button>
              <Button asChild variant="secondary" size="sm" className="w-full sm:w-fit">
                <a href="#events">Browse Events</a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Events Section */}
      <section id="events" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 md:py-20">
        <div className="mb-8 sm:mb-12">
          <h2 className="text-2xl xs:text-3xl sm:text-4xl font-bold text-foreground mb-2">Featured Events</h2>
          <p className="text-xs xs:text-sm text-muted-foreground">
            {events.length} {events.length === 1 ? 'event' : 'events'} available
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="bg-card/50 border-border animate-pulse">
                <CardHeader>
                  <div className="h-6 bg-muted rounded w-3/4 mb-2"></div>
                  <div className="h-4 bg-muted rounded w-1/2"></div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="h-4 bg-muted rounded"></div>
                    <div className="h-4 bg-muted rounded w-4/5"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : events.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {events.map((event) => (
                <Card key={event.id} className="bg-card border-border hover:border-primary hover:shadow-lg transition-all duration-300 h-full">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <CardTitle className="text-xl text-foreground line-clamp-2">
                          {event.name}
                        </CardTitle>
                        <CardDescription className="text-muted-foreground flex items-center gap-1 mt-1">
                          <MapPin className="h-4 w-4" />
                          {event.location}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {event.description || 'Amazing event with multiple ticket options'}
                    </p>

                    <div className="space-y-3 border-t border-border pt-4">
                      {event.ticketTypes.map(ticket => {
                        const hasEarlyBird =
                          ticket.earlyBirdPrice &&
                          ticket.earlyBirdDeadline

                        const formattedDeadline = hasEarlyBird
                          ? new Date(ticket.earlyBirdDeadline!).toLocaleDateString()
                          : null

                        return (
                          <div
                            key={ticket.id}
                            className="flex items-start justify-between border-t border-border pt-4 first:border-t-0 first:pt-0"
                          >
                            {/* Left Side */}
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-2 text-foreground font-medium">
                                <Ticket className="h-4 w-4 text-muted-foreground" />
                                {ticket.name}
                              </div>

                              {/* Early Bird Info */}
                              {hasEarlyBird && ticket.isEarlyBirdActive && (
                                <span className="text-xs text-primary font-medium">
                                  Early Bird · Ends {formattedDeadline}
                                </span>
                              )}

                              {/* Regular Price (secondary info) */}
                              {hasEarlyBird && ticket.isEarlyBirdActive && (
                                <span className="text-xs text-muted-foreground line-through">
                                  {event.currency} {ticket.regularPrice.toFixed(2)}
                                </span>
                              )}
                            </div>

                            {/* Right Side (Current Price) */}
                            <div className="text-right">
                              <p
                                className={`text-sm font-semibold ${ticket.isEarlyBirdActive ? "text-primary" : "text-foreground"
                                  }`}
                              >
                                {event.currency} {ticket.currentPrice.toFixed(2)}
                              </p>

                              {!ticket.isEarlyBirdActive && hasEarlyBird && (
                                <span className="text-xs text-muted-foreground">
                                  Early Bird ended
                                </span>
                              )}
                            </div>
                          </div>
                        )
                      })}

                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Users className="h-4 w-4" />
                          Capacity
                        </div>
                        <span className="text-foreground">
                          {event.maxAttendees} seats
                        </span>
                      </div>
                    </div>

                    <Button asChild className="w-full mt-4" size="sm">
                      <Link href={`/event/${event.id}`}>
                        Get Tickets
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
            ))}
          </div>
        ) : (
          <Card className="bg-card border-border">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Ticket className="h-12 w-12 text-muted-foreground mb-4 opacity-50" />
              <p className="text-lg font-medium text-foreground mb-2">No events yet</p>
              <p className="text-muted-foreground mb-6">
                Be the first to create an amazing event
              </p>
              <Button asChild>
                <Link href="/create-event">Create Event</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </section>

      {/* CTA Section */}
      <section className="border-t border-border bg-card/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 md:py-20">
          <div className="bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 rounded-lg sm:rounded-xl p-6 sm:p-8 md:p-12">
            <div className="text-center space-y-3 sm:space-y-4">
              <Badge variant="outline" className="text-xs sm:text-sm">Host Your Event</Badge>
              <h2 className="text-2xl xs:text-3xl sm:text-4xl font-bold text-foreground">
                Ready to Host an Event?
              </h2>
              <p className="text-sm xs:text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
                Create your event, set up multiple ticket types with pricing tiers, upload event flyers, and start selling tickets in minutes. Manage everything from one powerful dashboard.
              </p>
              <Button asChild size="sm" className="mt-4 sm:mt-6 w-full sm:w-fit block sm:inline-block">
                <Link href="/create-event">Create Event Now</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
