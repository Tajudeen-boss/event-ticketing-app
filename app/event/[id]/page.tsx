'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ArrowLeft, Calendar, MapPin, Users, DollarSign, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { ReceiptUpload } from '@/components/ReceiptUpload'

interface TicketType {
  id: string
  name: string
  price: number
  quantity: number
  quantitySold: number
  description?: string
}

interface Event {
  id: string
  name: string
  description?: string
  eventDate: string
  location: string
  organizerName: string
  organizerEmail: string
  earlyBirdPrice: number
  regularPrice: number
  earlyBirdDeadline: string
  currency: string
  maxAttendees: number
  flyerUrl?: string
  ticketTypes: TicketType[]
}

export default function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()

  const [event, setEvent] = useState<Event | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedTickets, setSelectedTickets] = useState<{ [key: string]: number }>({})
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [currentStep, setCurrentStep] = useState<'selection' | 'payment'>('selection')
  const [createdAttendeeId, setCreatedAttendeeId] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    const fetchEvent = async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/events/${id}`)
        if (res.ok) {
          const data = await res.json()
          setEvent(data)
          const initial: { [key: string]: number } = {}
          data.ticketTypes.forEach((t: TicketType) => {
            initial[t.id] = 0
          })
          setSelectedTickets(initial)
        } else {
          console.error('Failed to fetch event:', res.status)
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    fetchEvent()
  }, [id])

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleTicketQuantityChange = (ticketId: string, quantity: number) => {
    setSelectedTickets((prev) => ({
      ...prev,
      [ticketId]: Math.max(0, quantity),
    }))
  }

  const calculateTotalPrice = () => {
    if (!event) return 0
    return Object.entries(selectedTickets).reduce((total, [ticketId, quantity]) => {
      const ticket = event.ticketTypes.find((t) => t.id === ticketId)
      return total + (ticket?.price || 0) * quantity
    }, 0)
  }

  const getTotalTickets = () => {
    return Object.values(selectedTickets).reduce((a, b) => a + b, 0)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const totalTickets = getTotalTickets()
      if (totalTickets === 0) {
        toast.error('Please select at least one ticket')
        setIsSubmitting(false)
        return
      }

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventId: event?.id,
          firstName: formData.firstName,
          lastName: formData.lastName,
          attendeeEmail: formData.email,
          attendeePhone: formData.phone,
          selectedTickets,
          totalPrice: calculateTotalPrice(),
          currency: event?.currency,
        }),
      })

      if (response.ok) {
        const order = await response.json()
        // Get the first attendee ID created for this order
        const attendeesResponse = await fetch(`/api/registrations?eventId=${event?.id}&email=${formData.email}`)
        if (attendeesResponse.ok) {
          const attendeesData = await attendeesResponse.json()
          if (attendeesData.registrations && attendeesData.registrations.length > 0) {
            setCreatedAttendeeId(attendeesData.registrations[0].id)
          }
        }
        setCurrentStep('payment')
      } else {
        toast.error('Failed to create order')
      }
    } catch (error) {
      console.error('Error creating order:', error)
      toast.error('Error creating order')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePaymentSuccess = () => {
    toast.success('Receipt uploaded successfully! Waiting for admin confirmation.')
    setTimeout(() => {
      router.push('/')
    }, 2000)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-muted rounded w-1/4"></div>
            <div className="h-64 bg-muted rounded"></div>
            <div className="h-40 bg-muted rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <Card className="bg-card border-border mt-8">
            <CardContent className="flex items-center justify-center py-16">
              <p className="text-muted-foreground">Event not found</p>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const isEarlyBird = new Date() < new Date(event.earlyBirdDeadline)
  const currentPrice = isEarlyBird ? event.earlyBirdPrice : event.regularPrice

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Back Button */}
        <Button variant="ghost" onClick={() => router.back()} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Events
        </Button>

        {/* Event Header */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="md:col-span-2">
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  {isEarlyBird && (
                    <Badge className="bg-primary text-primary-foreground">
                      <Zap className="h-3 w-3 mr-1" />
                      Early Bird
                    </Badge>
                  )}
                </div>
                <h1 className="text-4xl font-bold text-foreground">{event.name}</h1>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-5 w-5" />
                  <span>
                    {new Date(event.eventDate).toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="h-5 w-5" />
                  <span>{event.location}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Users className="h-5 w-5" />
                  <span>Up to {event.maxAttendees} attendees</span>
                </div>
              </div>

              {event.description && (
                <div className="mt-6">
                  <h2 className="font-semibold text-foreground mb-2">About This Event</h2>
                  <p className="text-muted-foreground whitespace-pre-wrap">{event.description}</p>
                </div>
              )}

              <div className="mt-6 p-4 bg-card/50 border border-border rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">Organizer</p>
                    <p className="font-medium text-foreground">{event.organizerName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground text-right">Contact</p>
                    <p className="font-medium text-foreground text-right">{event.organizerEmail}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Flyer Image */}
          {event.flyerUrl && (
            <div className="md:col-span-1">
              <img
                src={event.flyerUrl}
                alt={event.name}
                className="w-full h-auto rounded-lg object-cover"
              />
            </div>
          )}
        </div>

        {/* Ticket Purchase Form */}
        {currentStep === 'selection' ? (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Ticket Selection */}
            <div className="md:col-span-2">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle>Select Tickets</CardTitle>
                <CardDescription>
                  Choose your ticket type(s) and quantity
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {event.ticketTypes.map((ticket) => {
                  const available = ticket.quantity - ticket.quantitySold
                  return (
                    <div key={ticket.id} className="border border-border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-semibold text-foreground">{ticket.name}</h3>
                          {ticket.description && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {ticket.description}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-bold text-primary">
                            {event.currency} {ticket.price.toFixed(2)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {available}/{ticket.quantity} left
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Label htmlFor={`qty-${ticket.id}`} className="text-sm">
                          Qty:
                        </Label>
                        <Input
                          id={`qty-${ticket.id}`}
                          type="number"
                          min="0"
                          max={available}
                          value={selectedTickets[ticket.id] || 0}
                          onChange={(e) =>
                            handleTicketQuantityChange(ticket.id, parseInt(e.target.value))
                          }
                          className="w-20 bg-background border-border text-foreground"
                        />
                        <span className="text-sm text-muted-foreground">
                          Available: {available}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          </div>

          {/* Order Summary */}
          <div>
            <Card className="bg-card border-border sticky top-24">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Total Tickets:</span>
                    <span className="font-medium text-foreground">{getTotalTickets()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Unit Price:</span>
                    <span className="font-medium text-foreground">
                      {event.currency} {currentPrice.toFixed(2)}
                    </span>
                  </div>
                  <div className="border-t border-border pt-2">
                    <div className="flex justify-between">
                      <span className="font-semibold text-foreground">Total:</span>
                      <span className="text-lg font-bold text-primary">
                        {event.currency} {calculateTotalPrice().toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Attendee Info */}
                <div className="space-y-3 border-t border-border pt-4">
                  <Label className="text-foreground font-semibold">Attendee Information</Label>
                  <div className="space-y-2">
                    <Input
                      name="firstName"
                      placeholder="First Name"
                      value={formData.firstName}
                      onChange={handleInputChange}
                      required
                      className="bg-background border-border text-foreground"
                    />
                    <Input
                      name="lastName"
                      placeholder="Last Name"
                      value={formData.lastName}
                      onChange={handleInputChange}
                      required
                      className="bg-background border-border text-foreground"
                    />
                    <Input
                      name="email"
                      type="email"
                      placeholder="Email Address"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                      className="bg-background border-border text-foreground"
                    />
                    <Input
                      name="phone"
                      type="tel"
                      placeholder="Phone Number"
                      value={formData.phone}
                      onChange={handleInputChange}
                      required
                      className="bg-background border-border text-foreground"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting || getTotalTickets() === 0}
                  className="w-full mt-6"
                >
                  {isSubmitting ? 'Processing...' : 'Book Tickets'}
                </Button>
              </CardContent>
            </Card>
          </div>
          </form>
        ) : (
          <div className="space-y-6">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle>Payment Verification</CardTitle>
                <CardDescription>
                  Please upload your proof of payment to verify your booking
                </CardDescription>
              </CardHeader>
              <CardContent>
                {createdAttendeeId && (
                  <ReceiptUpload
                    attendeeId={createdAttendeeId}
                    onSuccess={handlePaymentSuccess}
                  />
                )}
              </CardContent>
            </Card>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setCurrentStep('selection')
                  setCreatedAttendeeId(null)
                }}
              >
                Back to Tickets
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
