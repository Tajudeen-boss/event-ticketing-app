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
  const [selectedTicketTypeId, setSelectedTicketTypeId] = useState<string>('')
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [currentStep, setCurrentStep] = useState<'name' | 'receipt' | 'success'>('name')
  const [createdAttendeeId, setCreatedAttendeeId] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    if (!id) return
    const fetchEvent = async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/events/${id}`)
        if (res.ok) {
          const data = await res.json()
          setEvent(data)
          if (data.ticketTypes.length > 0) {
            setSelectedTicketTypeId(data.ticketTypes[0].id)
          }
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

  const getTicketPrice = (ticket: TicketType) => {
    const isEarlyBird = ticket.earlyBirdDeadline && new Date() < new Date(ticket.earlyBirdDeadline)
    return isEarlyBird && ticket.earlyBirdPrice !== null ? ticket.earlyBirdPrice : ticket.regularPrice
  }

  const calculateTotalPrice = () => {
    if (!event || !selectedTicketTypeId) return 0
    const ticket = event.ticketTypes.find((t) => t.id === selectedTicketTypeId)
    return ticket ? getTicketPrice(ticket) : 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    const selectedTicket = event?.ticketTypes.find(t => t.id === selectedTicketTypeId)
    if (!selectedTicket) {
      toast.error('Please select a ticket type')
      setIsSubmitting(false)
      return
    }

    try {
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
          selectedTickets: { [selectedTicket.id]: 1 }, // Fixed 1 ticket per email
          totalPrice: getTicketPrice(selectedTicket),
          currency: event?.currency,
        }),
      })

      if (response.ok) {
        const orderData = await response.json()
        // Use the attendee ID returned in the order response
        if (orderData.attendeeId) {
          setCreatedAttendeeId(orderData.attendeeId)
          setCurrentStep('receipt')
        } else {
          toast.error('Registration created but failed to proceed to payment. Please contact support.')
        }
      } else {
        const errorData = await response.json()
        toast.error(errorData.error || 'Failed to create registration')
      }
    } catch (error) {
      console.error('Error creating registration:', error)
      toast.error('Error during registration')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePaymentSuccess = () => {
    setSuccessMessage('Your registration is complete! We will send you a confirmation email shortly.')
    setCurrentStep('success')
    toast.success('Receipt uploaded successfully! Confirmation email coming soon.')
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



  const selectedTicket = event.ticketTypes.find(t => t.id === selectedTicketTypeId)
  const currentPrice = selectedTicket ? getTicketPrice(selectedTicket) : 0
  const isEarlyBird = selectedTicket?.earlyBirdDeadline && new Date() < new Date(selectedTicket.earlyBirdDeadline)

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Back Button */}
        <Button variant="ghost" onClick={() => router.back()} className="mb-4 sm:mb-6 px-2 sm:px-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          <span className="text-sm">Back</span>
        </Button>

        {/* Event Header */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-8 sm:mb-12">
          <div className="md:col-span-2">
            <div className="space-y-4 sm:space-y-4">
              <div>
                <h1 className="text-2xl xs:text-3xl sm:text-4xl font-bold text-foreground text-balance">{event.name}</h1>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs xs:text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4 flex-shrink-0" />
                  <span className="text-balance">
                    {new Date(event.eventDate).toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs xs:text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4 flex-shrink-0" />
                  <span className="text-balance">{event.location}</span>
                </div>
                <div className="flex items-center gap-2 text-xs xs:text-sm text-muted-foreground">
                  <Users className="h-4 w-4 flex-shrink-0" />
                  <span>Up to {event.maxAttendees} attendees</span>
                </div>
              </div>

              {event.description && (
                <div className="mt-4 sm:mt-6">
                  <h2 className="font-semibold text-sm xs:text-base text-foreground mb-2">About This Event</h2>
                  <p className="text-xs xs:text-sm text-muted-foreground whitespace-pre-wrap line-clamp-3 sm:line-clamp-none">{event.description}</p>
                </div>
              )}

              <div className="mt-4 sm:mt-6 p-3 sm:p-4 bg-card/50 border border-border rounded-lg">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground">Organizer</p>
                    <p className="font-medium text-sm text-foreground truncate">{event.organizerName}</p>
                  </div>
                  <div className="w-full sm:w-auto">
                    <p className="text-xs text-muted-foreground sm:text-right">Contact</p>
                    <p className="font-medium text-sm text-foreground truncate sm:text-right">{event.organizerEmail}</p>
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
                className="w-full h-auto rounded-lg object-cover max-h-64 sm:max-h-none"
              />
            </div>
          )}
        </div>

        {/* Multi-Step Booking Form */}
        <div>
          {/* Step Indicator */}
          <div className="flex justify-center gap-3 sm:gap-8 mb-6 sm:mb-8">
            <div className="flex flex-col items-center">
              <div className={`w-8 sm:w-10 h-8 sm:h-10 rounded-full flex items-center justify-center font-semibold text-xs sm:text-sm ${currentStep === 'name' || currentStep === 'receipt' || currentStep === 'success' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                1
              </div>
              <span className="text-xs mt-1 sm:mt-2 text-center text-foreground max-w-16 sm:max-w-none">Enter Name</span>
            </div>

            <div className="flex flex-col items-center">
              <div className={`w-8 sm:w-10 h-8 sm:h-10 rounded-full flex items-center justify-center font-semibold text-xs sm:text-sm ${currentStep === 'receipt' || currentStep === 'success' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                2
              </div>
              <span className="text-xs mt-1 sm:mt-2 text-center text-foreground max-w-16 sm:max-w-none">Upload Receipt</span>
            </div>

            <div className="flex flex-col items-center">
              <div className={`w-8 sm:w-10 h-8 sm:h-10 rounded-full flex items-center justify-center font-semibold text-xs sm:text-sm ${currentStep === 'success' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                3
              </div>
              <span className="text-xs mt-1 sm:mt-2 text-center text-foreground max-w-16 sm:max-w-none">Complete</span>
            </div>
          </div>

          {/* Step 1: Name Entry */}
          {currentStep === 'name' && (
            <form onSubmit={handleSubmit} className="max-w-2xl mx-auto px-4 sm:px-0">
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-lg sm:text-2xl">Enter Your Details</CardTitle>
                  <CardDescription className="text-xs sm:text-sm">
                    Provide your information to register for {event.name}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <Label htmlFor="firstName" className="text-foreground text-sm">First Name</Label>
                      <Input
                        id="firstName"
                        name="firstName"
                        placeholder="John"
                        value={formData.firstName}
                        onChange={handleInputChange}
                        required
                        className="mt-1 sm:mt-2 bg-background border-border text-foreground text-sm"
                      />
                    </div>
                    <div>
                      <Label htmlFor="lastName" className="text-foreground text-sm">Last Name</Label>
                      <Input
                        id="lastName"
                        name="lastName"
                        placeholder="Doe"
                        value={formData.lastName}
                        onChange={handleInputChange}
                        required
                        className="mt-1 sm:mt-2 bg-background border-border text-foreground text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="email" className="text-foreground">Email Address</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="john@example.com"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                      className="mt-2 bg-background border-border text-foreground"
                    />
                  </div>

                  <div>
                    <Label htmlFor="phone" className="text-foreground">Phone Number</Label>
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      placeholder="+1234567890"
                      value={formData.phone}
                      onChange={handleInputChange}
                      required
                      className="mt-2 bg-background border-border text-foreground"
                    />
                  </div>

                  <div className="space-y-3">
                    <Label className="text-foreground">Select Ticket Type</Label>
                    <div className="space-y-2">
                      {event.ticketTypes.map((ticket) => {
                        const hasEarlyBird =
                          ticket.earlyBirdPrice &&
                          ticket.earlyBirdDeadline

                        const isEarlyBirdActive =
                          hasEarlyBird &&
                          new Date() < new Date(ticket.earlyBirdDeadline!)

                        const currentPrice = isEarlyBirdActive
                          ? ticket.earlyBirdPrice!
                          : ticket.regularPrice

                        const formattedDeadline = hasEarlyBird
                          ? new Date(ticket.earlyBirdDeadline!).toLocaleDateString()
                          : null

                        const isSoldOut =
                          ticket.quantity !== null &&
                          ticket.quantitySold >= ticket.quantity

                        const ticketsLeft =
                          ticket.quantity !== null
                            ? ticket.quantity - ticket.quantitySold
                            : null

                        return (
                          <div
                            key={ticket.id}
                            className={`flex items-start justify-between rounded-lg border p-4 transition ${isSoldOut
                                ? "opacity-60 cursor-not-allowed"
                                : "hover:border-primary"
                              }`}
                          >
                            {/* LEFT SIDE */}
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-foreground">
                                  {ticket.name}
                                </span>

                                {isEarlyBirdActive && (
                                  <Badge className="bg-primary text-primary-foreground text-[10px] h-5 px-2">
                                    Early Bird
                                  </Badge>
                                )}

                                {isSoldOut && (
                                  <Badge variant="destructive" className="text-[10px] h-5 px-2">
                                    Sold Out
                                  </Badge>
                                )}
                              </div>

                              {/* Deadline */}
                              {isEarlyBirdActive && (
                                <span className="text-xs text-primary">
                                  Ends {formattedDeadline}
                                </span>
                              )}

                              {/* Regular Price (struck through if early bird active) */}
                              {isEarlyBirdActive && (
                                <span className="text-xs text-muted-foreground line-through">
                                  {event.currency} {ticket.regularPrice.toFixed(2)}
                                </span>
                              )}

                              {/* Remaining tickets */}
                              {ticketsLeft !== null && !isSoldOut && (
                                <span className="text-xs text-muted-foreground">
                                  {ticketsLeft} tickets left
                                </span>
                              )}
                            </div>

                            {/* RIGHT SIDE (Primary Price) */}
                            <div className="text-right">
                              <p
                                className={`text-lg font-bold ${isEarlyBirdActive
                                    ? "text-primary"
                                    : "text-foreground"
                                  }`}
                              >
                                {event.currency} {currentPrice.toFixed(2)}
                              </p>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  <div className="bg-secondary/30 border border-secondary rounded-lg p-4 mt-6">
                    <p className="text-sm text-foreground font-semibold">Registration Summary</p>
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-muted-foreground">1 x {selectedTicket?.name}</span>
                      <span className="text-primary font-bold">{event.currency} {currentPrice.toFixed(2)}</span>
                    </div>
                  </div>
                </CardContent>
                <div className="px-6 py-4 border-t border-border flex justify-end">
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6"
                  >
                    {isSubmitting ? 'Processing...' : 'Continue to Payment'}
                  </Button>
                </div>
              </Card>
            </form>
          )}

          {/* Step 2: Receipt Upload */}
          {currentStep === 'receipt' && (
            <div className="max-w-2xl mx-auto space-y-4 sm:space-y-6 px-4 sm:px-0">
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-lg sm:text-2xl">Upload Payment Receipt</CardTitle>
                  <CardDescription className="text-xs sm:text-sm">
                    Please upload proof of payment for your booking
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 sm:space-y-6">
                  {event.bankName && (
                    <div className="bg-muted p-3 sm:p-4 rounded-lg space-y-2 sm:space-y-3">
                      <h3 className="font-semibold text-foreground text-xs sm:text-sm uppercase tracking-wider">Bank Payment Details</h3>
                      <div className="grid grid-cols-1 gap-1 sm:gap-2">
                        <div className="flex flex-col sm:flex-row sm:justify-between text-xs sm:text-sm gap-1">
                          <span className="text-muted-foreground">Bank Name:</span>
                          <span className="font-medium text-foreground text-right sm:text-right break-words">{event.bankName}</span>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:justify-between text-xs sm:text-sm gap-1">
                          <span className="text-muted-foreground">Account Number:</span>
                          <span className="font-medium text-foreground text-right sm:text-right break-all">{event.accountNumber}</span>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:justify-between text-xs sm:text-sm gap-1">
                          <span className="text-muted-foreground">Account Name:</span>
                          <span className="font-medium text-foreground text-right sm:text-right break-words">{event.accountName}</span>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:justify-between text-xs sm:text-sm pt-2 border-t border-border mt-2 gap-1">
                          <span className="text-muted-foreground">Amount to Pay:</span>
                          <span className="font-bold text-primary text-right sm:text-right">{event.currency} {currentPrice.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  )}
                  {createdAttendeeId && (
                    <ReceiptUpload
                      attendeeId={createdAttendeeId}
                      onSuccess={handlePaymentSuccess}
                    />
                  )}
                </CardContent>
              </Card>
              <div className="flex justify-start">
                <Button
                  variant="outline"
                  onClick={() => {
                    setCurrentStep('name')
                    setCreatedAttendeeId(null)
                  }}
                >
                  Back to Details
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Success */}
          {currentStep === 'success' && (
            <div className="max-w-2xl mx-auto">
              <Card className="bg-card border-border">
                <CardContent className="pt-12 pb-12 flex flex-col items-center text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-foreground">Registration Complete!</h2>
                    <p className="text-muted-foreground mt-2">{successMessage}</p>
                  </div>
                  <p className="text-sm text-muted-foreground mt-4">
                    We will review your payment and send a confirmation email with your QR code shortly.
                  </p>
                  <Button
                    onClick={() => router.push('/')}
                    className="mt-6 px-8"
                  >
                    Back to Home
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
