'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Calendar, CheckCircle2, MapPin, Sparkles, Ticket, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface TicketType {
  id: string
  name: string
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
  flyerUrl?: string
  pricingMode: 'PAID' | 'FREE'
  startingPrice: number
  _count?: {
    attendees: number
    orders: number
  }
}

const features = [
  'Create paid or free events from one workflow',
  'Accept registrations with admin approval tools',
  'Track capacity, attendees, and event performance',
]

export default function HomePage() {
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await fetch('/api/events')
        if (!response.ok) throw new Error('Failed to fetch events')
        const data = await response.json()
        setEvents(data)
      } catch (error) {
        console.error('Failed to fetch events:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchEvents()
  }, [])

  const featuredEvent = events[0]
  const stats = useMemo(
    () => [
      { label: 'Live events', value: events.length },
      {
        label: 'Free experiences',
        value: events.filter((event) => event.pricingMode === 'FREE').length,
      },
      {
        label: 'Seats advertised',
        value: events.reduce((sum, event) => sum + event.maxAttendees, 0),
      },
    ],
    [events],
  )

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f9fbfa_0%,#f3f7f4_38%,#eef3ef_100%)]">
      <section className="relative overflow-hidden border-b border-border/70">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(31,176,113,0.18),transparent_30%),radial-gradient(circle_at_top_right,rgba(13,148,136,0.12),transparent_35%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-[1.2fr_0.8fr] md:py-24">
          <div className="space-y-8">
            <Badge variant="outline" className="w-fit border-primary/30 bg-background/70 px-4 py-1 text-primary backdrop-blur">
              Event ticketing for modern organizers
            </Badge>

            <div className="space-y-5">
              <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-foreground sm:text-6xl">
                Launch better event pages, collect registrations, and manage everything in one place.
              </h1>
              <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
                ScanTix helps you run polished event experiences with rich landing pages, free RSVP flows, paid ticket tiers, and admin tools that keep your operations tidy.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-12 px-6">
                <Link href="/create-event">
                  Create an Event
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-12 px-6 bg-background/70">
                <a href="#events">Browse Events</a>
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {stats.map((stat) => (
                <Card key={stat.label} className="border-border/70 bg-background/80 shadow-sm backdrop-blur">
                  <CardContent className="pt-6">
                    <p className="text-3xl font-semibold text-foreground">{stat.value}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{stat.label}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="absolute -left-6 top-10 hidden h-24 w-24 rounded-full bg-primary/15 blur-2xl md:block" />
            <div className="relative overflow-hidden rounded-[32px] border border-border/70 bg-slate-950 text-white shadow-2xl">
              <div className="absolute inset-0 bg-[linear-gradient(145deg,rgba(31,176,113,0.28),rgba(15,23,42,0.12)_45%,rgba(15,23,42,0.92))]" />
              <div className="relative space-y-6 p-7">
                <div className="flex items-center justify-between">
                  <Badge className="bg-white/12 text-white hover:bg-white/12">Organizer view</Badge>
                  <Sparkles className="h-5 w-5 text-emerald-300" />
                </div>
                <div className="space-y-3">
                  <p className="text-sm uppercase tracking-[0.3em] text-white/60">Why teams switch</p>
                  <h2 className="text-3xl font-semibold">
                    Free and paid event workflows without the usual clutter.
                  </h2>
                  <p className="text-sm leading-6 text-white/70">
                    Build standout pages, manage edits quickly, and let attendees reserve seats in the flow that fits each event.
                  </p>
                </div>
                <div className="space-y-3 rounded-3xl bg-white/8 p-5 backdrop-blur">
                  {features.map((feature) => (
                    <div key={feature} className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-300" />
                      <span className="text-sm text-white/85">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-5 md:grid-cols-3">
          <Card className="border-border/70 bg-background/85 shadow-sm">
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Flexible monetization</p>
              <h3 className="mt-2 text-xl font-semibold text-foreground">Paid tickets or free RSVP</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Choose what each event needs instead of forcing every experience into the same checkout flow.
              </p>
            </CardContent>
          </Card>
          <Card className="border-border/70 bg-background/85 shadow-sm">
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Operational clarity</p>
              <h3 className="mt-2 text-xl font-semibold text-foreground">CRUD tools built for admins</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Edit event details, remove outdated listings, and keep your catalog clean as plans change.
              </p>
            </CardContent>
          </Card>
          <Card className="border-border/70 bg-background/85 shadow-sm">
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Better first impressions</p>
              <h3 className="mt-2 text-xl font-semibold text-foreground">A homepage that feels ready to sell</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Strong hero sections, premium cards, and clearer calls to action help attendees move faster.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section id="events" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge variant="outline" className="mb-3 border-primary/20 bg-primary/5 text-primary">
              Live catalog
            </Badge>
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">Events people can register for right now</h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              From RSVP-only meetups to premium ticketed experiences, your audience gets a clean path into each event.
            </p>
          </div>
          {featuredEvent && (
            <div className="rounded-2xl border border-border/70 bg-background/85 px-4 py-3 text-sm shadow-sm">
              <p className="text-muted-foreground">Featured next up</p>
              <p className="font-medium text-foreground">{featuredEvent.name}</p>
            </div>
          )}
        </div>

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Card key={index} className="overflow-hidden border-border/70 bg-background/70 animate-pulse">
                <div className="h-52 bg-muted" />
                <CardContent className="space-y-4 pt-6">
                  <div className="h-6 w-2/3 rounded bg-muted" />
                  <div className="h-4 w-full rounded bg-muted" />
                  <div className="h-4 w-5/6 rounded bg-muted" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : events.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {events.map((event) => (
              <Card key={event.id} className="group overflow-hidden rounded-[28px] border-border/70 bg-background/90 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
                <div className="relative h-56 overflow-hidden bg-muted">
                  {event.flyerUrl ? (
                    <img src={event.flyerUrl} alt={event.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-[linear-gradient(135deg,rgba(31,176,113,0.2),rgba(15,23,42,0.04))]">
                      <Ticket className="h-10 w-10 text-primary" />
                    </div>
                  )}
                  <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                    <Badge className={event.pricingMode === 'FREE' ? 'bg-emerald-600 text-white hover:bg-emerald-600' : ''}>
                      {event.pricingMode === 'FREE' ? 'Free Registration' : 'Paid Ticket'}
                    </Badge>
                    {event.ticketTypes.some((ticket) => ticket.isEarlyBirdActive) && (
                      <Badge variant="outline" className="border-white/40 bg-white/15 text-white">
                        Early Bird
                      </Badge>
                    )}
                  </div>
                </div>

                <CardContent className="space-y-5 p-6">
                  <div className="space-y-3">
                    <h3 className="text-2xl font-semibold text-foreground line-clamp-2">{event.name}</h3>
                    <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">
                      {event.description || 'A polished event experience ready for registrations and attendees.'}
                    </p>
                  </div>

                  <div className="space-y-3 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-primary" />
                      <span>{formatDate(event.eventDate)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-primary" />
                      <span>{event.location}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-primary" />
                      <span>{event.maxAttendees} total seats</span>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-muted/40 p-4">
                    <p className="text-sm text-muted-foreground">Entry</p>
                    <p className="mt-1 text-xl font-semibold text-foreground">
                      {event.pricingMode === 'FREE' ? 'Free' : `${event.currency} ${event.startingPrice.toFixed(2)}`}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {event.pricingMode === 'FREE'
                        ? 'Simple registration with no payment step.'
                        : `${event.ticketTypes.length} ticket option${event.ticketTypes.length === 1 ? '' : 's'} available.`}
                    </p>
                  </div>

                  <Button asChild className="h-11 w-full">
                    <Link href={`/event/${event.id}`}>
                      {event.pricingMode === 'FREE' ? 'Register for Free' : 'View Event'}
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-border/70 bg-background/90 shadow-sm">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-5 rounded-full bg-primary/10 p-4 text-primary">
                <Ticket className="h-7 w-7" />
              </div>
              <h3 className="text-2xl font-semibold text-foreground">No events published yet</h3>
              <p className="mt-2 max-w-md text-muted-foreground">
                Start by creating your first event and give your homepage something worth clicking into.
              </p>
              <Button asChild className="mt-6">
                <Link href="/create-event">Create Event</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </section>

      <section className="border-y border-border/70 bg-slate-950 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-14 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <Badge className="bg-white/10 text-white hover:bg-white/10">Ready to upgrade your front door?</Badge>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              Give every event a cleaner sales journey and your admins better control.
            </h2>
            <p className="mt-3 text-white/70">
              Create a premium event listing, decide whether it is free or paid, and manage edits from a proper organizer dashboard.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="bg-white text-slate-950 hover:bg-white/90">
              <Link href="/create-event">Start Creating</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white">
              <Link href="/admin">Open Admin</Link>
            </Button>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:px-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-medium text-foreground">ScanTix</p>
          <p>Modern event ticketing and registration management for fast-moving teams.</p>
        </div>
        <div className="flex gap-5">
          <Link href="/" className="hover:text-foreground">Home</Link>
          <Link href="/create-event" className="hover:text-foreground">Create</Link>
          <Link href="/admin" className="hover:text-foreground">Admin</Link>
        </div>
      </footer>
    </div>
  )
}
