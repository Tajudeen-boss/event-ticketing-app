'use client'

import { use, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Calendar, CheckCircle2, CreditCard, MapPin, ShieldCheck, Ticket, Users } from 'lucide-react'
import { toast } from 'sonner'
import { ReceiptUpload } from '@/components/ReceiptUpload'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface TicketType {
  id: string
  name: string
  description?: string
  earlyBirdPrice: number | null
  earlyBirdDeadline: string | null
  regularPrice: number
  regularDeadline: string | null
  quantity: number | null
  quantitySold: number
}

interface Event {
  id: string
  name: string
  description?: string
  eventDate: string
  location: string
  organizerName: string
  organizerEmail: string
  bankName: string | null
  accountNumber: string | null
  accountName: string | null
  currency: string
  maxAttendees: number
  flyerUrl?: string
  ticketTypes: TicketType[]
  pricingMode: 'PAID' | 'FREE'
  _count?: {
    attendees: number
  }
}

type Step = 'details' | 'payment' | 'success'

export default function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()

  const [event, setEvent] = useState<Event | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedTicketTypeId, setSelectedTicketTypeId] = useState('')
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [currentStep, setCurrentStep] = useState<Step>('details')
  const [registrationPayload, setRegistrationPayload] = useState<Record<string, string> | null>(null)
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    if (!id) return

    const fetchEvent = async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/events/${id}`)
        if (!res.ok) throw new Error('Failed to fetch event')
        const data = await res.json()
        setEvent(data)
        if (data.ticketTypes.length > 0) {
          setSelectedTicketTypeId(data.ticketTypes[0].id)
        }
      } catch (error) {
        console.error(error)
      } finally {
        setLoading(false)
      }
    }

    fetchEvent()
  }, [id])

  const selectedTicket = useMemo(
    () => event?.ticketTypes.find((ticket) => ticket.id === selectedTicketTypeId) || null,
    [event, selectedTicketTypeId],
  )

  const getTicketPrice = (ticket: TicketType) => {
    const isEarlyBird = ticket.earlyBirdDeadline && new Date() < new Date(ticket.earlyBirdDeadline)
    return isEarlyBird && ticket.earlyBirdPrice !== null ? ticket.earlyBirdPrice : ticket.regularPrice
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const submitRegistration = async (mode: 'validate' | 'complete') => {
    if (!event) return false

    const response = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: formData.email,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phoneNumber: formData.phone,
        eventId: event.id,
        ticketType: selectedTicket?.name,
        checkOnly: mode === 'validate',
      }),
    })

    const result = await response.json()
    if (!response.ok) {
      toast.error(result.error || 'Registration failed')
      return false
    }

    if (mode === 'validate') {
      setRegistrationPayload({
        email: formData.email,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phoneNumber: formData.phone,
      })
    } else {
      setSuccessMessage(result.message || 'Registration successful.')
    }

    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!event) return

    if (event.pricingMode === 'PAID' && !selectedTicket) {
      toast.error('Please select a ticket type')
      return
    }

    setIsSubmitting(true)
    try {
      if (event.pricingMode === 'FREE') {
        const ok = await submitRegistration('complete')
        if (ok) {
          setCurrentStep('success')
          toast.success('Registration completed successfully')
        }
      } else {
        const ok = await submitRegistration('validate')
        if (ok) {
          setCurrentStep('payment')
          toast.success('Details confirmed. Upload your receipt to finish.')
        }
      }
    } catch (error) {
      console.error('Error submitting registration:', error)
      toast.error('Unable to complete registration right now')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReceiptSuccess = () => {
    setSuccessMessage('Your registration is complete. We will review your payment and send confirmation shortly.')
    setCurrentStep('success')
    toast.success('Receipt uploaded successfully')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <div className="space-y-6 animate-pulse">
            <div className="h-8 w-1/4 rounded bg-muted" />
            <div className="h-72 rounded-[32px] bg-muted" />
            <div className="h-64 rounded-[32px] bg-muted" />
          </div>
        </div>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <Card className="mt-8">
            <CardContent className="flex items-center justify-center py-16">
              <p className="text-muted-foreground">Event not found</p>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const currentPrice = selectedTicket ? getTicketPrice(selectedTicket) : 0
  const isEarlyBird = Boolean(selectedTicket?.earlyBirdDeadline && new Date() < new Date(selectedTicket.earlyBirdDeadline))

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f9fbfa_0%,#f1f5f2_100%)]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <Button variant="ghost" onClick={() => router.back()} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Events
        </Button>

        <div className="overflow-hidden rounded-[32px] border border-border/70 bg-background/90 shadow-sm">
          <div className="grid gap-0 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="p-6 sm:p-8 lg:p-10">
              <div className="mb-5 flex flex-wrap gap-2">
                <Badge className={event.pricingMode === 'FREE' ? 'bg-emerald-600 text-white hover:bg-emerald-600' : ''}>
                  {event.pricingMode === 'FREE' ? 'Free registration' : 'Paid event'}
                </Badge>
                {isEarlyBird && <Badge variant="outline">Early bird active</Badge>}
              </div>

              <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">{event.name}</h1>
              <p className="mt-4 max-w-2xl whitespace-pre-wrap text-base leading-7 text-muted-foreground">
                {event.description || 'A polished event experience is waiting for you.'}
              </p>

              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-muted/40 p-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4 text-primary" />
                    Event date
                  </div>
                  <p className="mt-2 font-medium text-foreground">{new Date(event.eventDate).toLocaleString()}</p>
                </div>
                <div className="rounded-2xl bg-muted/40 p-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4 text-primary" />
                    Venue
                  </div>
                  <p className="mt-2 font-medium text-foreground">{event.location}</p>
                </div>
                <div className="rounded-2xl bg-muted/40 p-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Users className="h-4 w-4 text-primary" />
                    Capacity
                  </div>
                  <p className="mt-2 font-medium text-foreground">{event.maxAttendees} attendees</p>
                </div>
                <div className="rounded-2xl bg-muted/40 p-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Organizer
                  </div>
                  <p className="mt-2 font-medium text-foreground">{event.organizerName}</p>
                  <p className="text-sm text-muted-foreground">{event.organizerEmail}</p>
                </div>
              </div>
            </div>

            <div className="border-t border-border/70 bg-muted/20 p-6 sm:p-8 lg:border-l lg:border-t-0">
              {event.flyerUrl ? (
                <img src={event.flyerUrl} alt={event.name} className="h-full max-h-[420px] w-full rounded-[28px] object-cover" />
              ) : (
                <div className="flex h-full min-h-[280px] items-center justify-center rounded-[28px] bg-[linear-gradient(135deg,rgba(31,176,113,0.18),rgba(15,23,42,0.04))]">
                  <Ticket className="h-12 w-12 text-primary" />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          <Card className="h-fit border-border/70 bg-background/90 shadow-sm">
            <CardHeader>
              <CardTitle>{event.pricingMode === 'FREE' ? 'Registration Summary' : 'Booking Summary'}</CardTitle>
              <CardDescription>
                {event.pricingMode === 'FREE'
                  ? 'Reserve your seat with a simple registration.'
                  : 'Choose your ticket tier and complete payment verification.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {event.pricingMode === 'PAID' ? (
                <>
                  <div className="space-y-3">
                    {event.ticketTypes.map((ticket) => {
                      const active = selectedTicketTypeId === ticket.id
                      const price = getTicketPrice(ticket)
                      return (
                        <button
                          key={ticket.id}
                          type="button"
                          onClick={() => setSelectedTicketTypeId(ticket.id)}
                          className={`w-full rounded-2xl border p-4 text-left transition ${active ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'}`}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <p className="font-semibold text-foreground">{ticket.name}</p>
                              <p className="mt-1 text-sm text-muted-foreground">{ticket.description || 'Access for this ticket category.'}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold text-foreground">{event.currency} {price.toFixed(2)}</p>
                              {ticket.quantity != null && (
                                <p className="text-xs text-muted-foreground">{Math.max(ticket.quantity - ticket.quantitySold, 0)} left</p>
                              )}
                            </div>
                          </div>
                        </button>
                      )
                    })}
                  </div>

                  <div className="rounded-2xl bg-muted/40 p-4">
                    <p className="text-sm text-muted-foreground">Selected price</p>
                    <p className="mt-1 text-2xl font-semibold text-foreground">
                      {event.currency} {currentPrice.toFixed(2)}
                    </p>
                    {selectedTicket && selectedTicket.earlyBirdPrice != null && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {isEarlyBird ? 'Early bird pricing is active now.' : 'Regular pricing is currently in effect.'}
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-border bg-background p-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <CreditCard className="h-4 w-4 text-primary" />
                      Bank transfer details
                    </div>
                    <div className="mt-3 space-y-2 text-sm text-muted-foreground">
                      <p><span className="font-medium text-foreground">Bank:</span> {event.bankName || 'Not provided'}</p>
                      <p><span className="font-medium text-foreground">Account No:</span> {event.accountNumber || 'Not provided'}</p>
                      <p><span className="font-medium text-foreground">Account Name:</span> {event.accountName || 'Not provided'}</p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-4 rounded-2xl bg-emerald-50 p-5 text-emerald-950">
                  <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">Free seat reservation</Badge>
                  <p className="text-sm leading-6">
                    No payment is required for this event. Fill the form and your registration will be captured immediately.
                  </p>
                  <div className="rounded-2xl bg-white/75 p-4 text-sm">
                    <p className="font-medium text-foreground">What happens next</p>
                    <p className="mt-2 text-muted-foreground">
                      Submit your details, reserve your spot, and wait for any follow-up communication from the organizer.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div>
            {currentStep === 'details' && (
              <Card className="border-border/70 bg-background/90 shadow-sm">
                <CardHeader>
                  <CardTitle>{event.pricingMode === 'FREE' ? 'Register for this event' : 'Enter your details'}</CardTitle>
                  <CardDescription>
                    {event.pricingMode === 'FREE'
                      ? 'Reserve your place with your attendee information.'
                      : 'We will validate your details before you upload payment evidence.'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="firstName">First Name</Label>
                        <Input id="firstName" name="firstName" value={formData.firstName} onChange={handleInputChange} required className="mt-2" />
                      </div>
                      <div>
                        <Label htmlFor="lastName">Last Name</Label>
                        <Input id="lastName" name="lastName" value={formData.lastName} onChange={handleInputChange} required className="mt-2" />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="email">Email Address</Label>
                      <Input id="email" name="email" type="email" value={formData.email} onChange={handleInputChange} required className="mt-2" />
                    </div>

                    <div>
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input id="phone" name="phone" type="tel" value={formData.phone} onChange={handleInputChange} required className="mt-2" />
                    </div>

                    <Button type="submit" className="h-11 w-full" disabled={isSubmitting}>
                      {isSubmitting
                        ? event.pricingMode === 'FREE'
                          ? 'Registering...'
                          : 'Validating...'
                        : event.pricingMode === 'FREE'
                          ? 'Complete Free Registration'
                          : 'Continue to Payment Step'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}

            {currentStep === 'payment' && registrationPayload && (
              <div className="space-y-4">
                <Card className="border-border/70 bg-background/90 shadow-sm">
                  <CardHeader>
                    <CardTitle>Upload your payment receipt</CardTitle>
                    <CardDescription>
                      Pay using the bank details shown and upload your proof of payment to finish registration.
                    </CardDescription>
                  </CardHeader>
                </Card>

                <ReceiptUpload
                  registrationData={registrationPayload}
                  eventId={event.id}
                  ticketType={selectedTicket?.name}
                  onSuccess={handleReceiptSuccess}
                />
              </div>
            )}

            {currentStep === 'success' && (
              <Card className="border-border/70 bg-background/90 shadow-sm">
                <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="mb-5 rounded-full bg-primary/10 p-4 text-primary">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h2 className="text-3xl font-semibold text-foreground">Registration successful</h2>
                  <p className="mt-3 max-w-xl text-muted-foreground">{successMessage}</p>
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                    <Button onClick={() => router.push('/')}>Back to Home</Button>
                    <Button variant="outline" onClick={() => router.refresh()}>
                      Stay on this page
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
