'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { format } from 'date-fns'
import { Calendar, MapPin, Ticket, Loader2 } from 'lucide-react'

interface Event {
  id: string
  name: string
  description?: string
  date: string
  location: string
  maxAttendees: number
  ticketPrice: number
  _count: {
    attendees: number
  }
}

interface EventSelectorProps {
  onEventSelected: (eventId: string, eventName: string) => void
}

export function EventSelector({ onEventSelected }: EventSelectorProps) {
  const [events, setEvents] = useState<Event[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await fetch('/api/events')
        if (!response.ok) throw new Error('Failed to fetch events')
        const data = await response.json()
        setEvents(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load events')
      } finally {
        setIsLoading(false)
      }
    }

    fetchEvents()
  }, [])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (error) {
    return (
      <Card className="border-destructive">
        <CardContent className="pt-6">
          <p className="text-sm text-destructive">{error}</p>
        </CardContent>
      </Card>
    )
  }

  if (events.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground text-center">No upcoming events</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {events.map((event) => {
        const spotsAvailable = event.maxAttendees - event._count.attendees
        const isFull = spotsAvailable <= 0

        return (
          <Card key={event.id} className={isFull ? 'opacity-50' : ''}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle>{event.name}</CardTitle>
                  <CardDescription>{event.description}</CardDescription>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-primary">${event.ticketPrice}</p>
                  <p className="text-xs text-muted-foreground">per ticket</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>{format(new Date(event.date), 'MMM dd, yyyy h:mm a')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span>{event.location}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t">
                  <div className="flex items-center gap-2">
                    <Ticket className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">
                      {spotsAvailable > 0 ? (
                        <>
                          <span className="font-semibold">{spotsAvailable}</span>
                          <span className="text-muted-foreground"> spots available</span>
                        </>
                      ) : (
                        <span className="text-destructive font-semibold">Event Full</span>
                      )}
                    </span>
                  </div>
                  <Button
                    onClick={() => onEventSelected(event.id, event.name)}
                    disabled={isFull}
                    size="sm"
                  >
                    Register
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
