'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { AlertCircle, CreditCard, Gift, Save, Trash2, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

interface TicketTypeForm {
  name: string
  description: string
  earlyBirdPrice: string
  earlyBirdDeadline: string
  regularPrice: string
  regularDeadline: string
  quantity: string
}

interface EventResponse {
  id: string
  name: string
  description?: string
  eventDate: string
  location: string
  currency: string
  maxAttendees: number
  flyerUrl?: string
  bankName?: string | null
  accountNumber?: string | null
  accountName?: string | null
  pricingMode: 'PAID' | 'FREE'
  ticketTypes: Array<{
    id: string
    name: string
    description?: string
    earlyBirdPrice?: number | null
    earlyBirdDeadline?: string | null
    regularPrice: number
    regularDeadline?: string | null
    quantity?: number | null
  }>
}

const TICKET_TYPES = ['VIP', 'VVIP', 'Regular', 'OnSite', 'Remote', 'Table of 5']
const CURRENCIES = ['USD', 'NGN', 'GBP']

const createEmptyTicketType = (typeName: string): TicketTypeForm => ({
  name: typeName,
  description: `${typeName} ticket`,
  earlyBirdPrice: '',
  earlyBirdDeadline: '',
  regularPrice: '0',
  regularDeadline: '',
  quantity: '',
})

const toDateTimeLocal = (dateValue?: string | null) => {
  if (!dateValue) return ''
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return ''
  const offset = date.getTimezoneOffset()
  const localDate = new Date(date.getTime() - offset * 60_000)
  return localDate.toISOString().slice(0, 16)
}

export default function CreateEventPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center">
            <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-primary" />
            <p className="text-muted-foreground">Loading event builder...</p>
          </div>
        </div>
      }
    >
      <CreateEventContent />
    </Suspense>
  )
}

function CreateEventContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const eventId = searchParams.get('eventId')
  const isEditMode = Boolean(eventId)

  const [loading, setLoading] = useState(false)
  const [loadingEvent, setLoadingEvent] = useState(false)
  const [isAuthenticating, setIsAuthenticating] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [adminData, setAdminData] = useState<{ id: string; name: string; email: string } | null>(null)
  const [flyerPreview, setFlyerPreview] = useState<string | null>(null)
  const [uploadingFlyer, setUploadingFlyer] = useState(false)
  const [selectedTicketTypes, setSelectedTicketTypes] = useState<TicketTypeForm[]>([])

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    eventDate: '',
    location: '',
    currency: 'USD',
    maxAttendees: '500',
    flyerUrl: '',
    bankName: '',
    accountNumber: '',
    accountName: '',
    pricingMode: 'PAID' as 'PAID' | 'FREE',
  })

  const pageTitle = isEditMode ? 'Edit Event' : 'Create New Event'
  const submitLabel = isEditMode ? 'Save Changes' : 'Create Event'
  const helperCopy = useMemo(
    () =>
      formData.pricingMode === 'FREE'
        ? 'Free events only require attendee registration. Payment and receipt upload are skipped.'
        : 'Paid events use bank transfer and receipt upload for attendee verification.',
    [formData.pricingMode],
  )

  useEffect(() => {
    checkAuthentication()
  }, [])

  useEffect(() => {
    if (isAuthenticated && eventId) {
      loadEvent(eventId)
    }
  }, [isAuthenticated, eventId])

  const checkAuthentication = async () => {
    try {
      const response = await fetch('/api/admin/session', { method: 'GET' })
      if (!response.ok) {
        setIsAuthenticated(false)
        setTimeout(() => router.push('/admin/login'), 500)
        return
      }

      const data = await response.json()
      setAdminData(data)
      setIsAuthenticated(true)
    } catch {
      setIsAuthenticated(false)
      setTimeout(() => router.push('/admin/login'), 500)
    } finally {
      setIsAuthenticating(false)
    }
  }

  const loadEvent = async (id: string) => {
    try {
      setLoadingEvent(true)
      const response = await fetch(`/api/events/${id}`)
      const data: EventResponse = await response.json()

      if (!response.ok) {
        toast.error('Failed to load event')
        router.push('/admin')
        return
      }

      setFormData({
        name: data.name,
        description: data.description || '',
        eventDate: toDateTimeLocal(data.eventDate),
        location: data.location,
        currency: data.currency,
        maxAttendees: String(data.maxAttendees),
        flyerUrl: data.flyerUrl || '',
        bankName: data.bankName || '',
        accountNumber: data.accountNumber || '',
        accountName: data.accountName || '',
        pricingMode: data.pricingMode,
      })
      setFlyerPreview(data.flyerUrl || null)
      setSelectedTicketTypes(
        data.ticketTypes.map((ticket) => ({
          name: ticket.name,
          description: ticket.description || '',
          earlyBirdPrice: ticket.earlyBirdPrice != null ? String(ticket.earlyBirdPrice) : '',
          earlyBirdDeadline: toDateTimeLocal(ticket.earlyBirdDeadline),
          regularPrice: String(ticket.regularPrice ?? 0),
          regularDeadline: toDateTimeLocal(ticket.regularDeadline),
          quantity: ticket.quantity != null ? String(ticket.quantity) : '',
        })),
      )
    } catch (error) {
      console.error('Error loading event:', error)
      toast.error('Unable to load this event for editing')
      router.push('/admin')
    } finally {
      setLoadingEvent(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const setPricingMode = (pricingMode: 'PAID' | 'FREE') => {
    setFormData((prev) => ({
      ...prev,
      pricingMode,
      ...(pricingMode === 'FREE'
        ? {
            bankName: '',
            accountNumber: '',
            accountName: '',
          }
        : {}),
    }))

    if (pricingMode === 'FREE') {
      setSelectedTicketTypes([])
    }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingFlyer(true)

    const reader = new FileReader()
    reader.onloadend = () => {
      setFlyerPreview(reader.result as string)
    }
    reader.readAsDataURL(file)

    try {
      const payload = new FormData()
      payload.append('file', file)

      const response = await fetch('/api/upload-flyer', {
        method: 'POST',
        body: payload,
      })

      const data = await response.json()
      if (!response.ok) {
        toast.error(data.error || 'Failed to upload flyer')
        setFlyerPreview(formData.flyerUrl || null)
        return
      }

      setFormData((prev) => ({
        ...prev,
        flyerUrl: data.url,
      }))
      toast.success('Flyer uploaded successfully')
    } catch (error) {
      console.error('Error uploading flyer:', error)
      toast.error('Error uploading flyer. Please try again.')
      setFlyerPreview(formData.flyerUrl || null)
    } finally {
      setUploadingFlyer(false)
    }
  }

  const toggleTicketType = (typeName: string) => {
    setSelectedTicketTypes((prev) =>
      prev.some((ticket) => ticket.name === typeName)
        ? prev.filter((ticket) => ticket.name !== typeName)
        : [...prev, createEmptyTicketType(typeName)],
    )
  }

  const updateTicketType = (index: number, field: keyof TicketTypeForm, value: string) => {
    setSelectedTicketTypes((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      return updated
    })
  }

  const removeTicketType = (index: number) => {
    setSelectedTicketTypes((prev) => prev.filter((_, currentIndex) => currentIndex !== index))
  }

  const buildPayload = () => ({
    ...formData,
    maxAttendees: Number(formData.maxAttendees),
    ticketTypes:
      formData.pricingMode === 'PAID'
        ? selectedTicketTypes.map((ticket) => ({
            name: ticket.name,
            description: ticket.description,
            earlyBirdPrice: ticket.earlyBirdPrice ? Number(ticket.earlyBirdPrice) : null,
            earlyBirdDeadline: ticket.earlyBirdDeadline || null,
            regularPrice: Number(ticket.regularPrice || 0),
            regularDeadline: ticket.regularDeadline || null,
            quantity: ticket.quantity ? Number(ticket.quantity) : null,
          }))
        : [],
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch(eventId ? `/api/events/${eventId}` : '/api/events', {
        method: eventId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(buildPayload()),
      })

      const data = await response.json()
      if (!response.ok) {
        toast.error(data.error || `Failed to ${isEditMode ? 'update' : 'create'} event`)
        return
      }

      toast.success(isEditMode ? 'Event updated successfully!' : 'Event created successfully!')
      setTimeout(() => {
        router.push(`/admin/dashboard?event=${data.id}`)
      }, 800)
    } catch (error) {
      console.error('Error saving event:', error)
      toast.error('There was a problem saving your event.')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!eventId) return
    const confirmed = window.confirm('Delete this event? This will also remove registrations and cannot be undone.')
    if (!confirmed) return

    setLoading(true)
    try {
      const response = await fetch(`/api/events/${eventId}`, { method: 'DELETE' })
      const data = await response.json()

      if (!response.ok) {
        toast.error(data.error || 'Failed to delete event')
        return
      }

      toast.success('Event deleted successfully')
      router.push('/admin')
    } catch (error) {
      console.error('Delete error:', error)
      toast.error('Unable to delete event right now')
    } finally {
      setLoading(false)
    }
  }

  if (isAuthenticating || loadingEvent) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-primary" />
          <p className="text-muted-foreground">{loadingEvent ? 'Loading event...' : 'Checking authentication...'}</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>You must be logged in as an organizer to manage events.</AlertDescription>
            </Alert>
            <Button onClick={() => router.push('/admin/login')} className="mt-4 w-full">
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(31,176,113,0.12),transparent_35%),linear-gradient(180deg,rgba(250,252,251,1),rgba(244,247,245,1))]">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8 flex flex-col gap-4 rounded-3xl border border-border/70 bg-background/85 p-6 shadow-sm backdrop-blur sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <Badge variant="outline" className="w-fit border-primary/25 bg-primary/5 text-primary">
              Organizer Workspace
            </Badge>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{pageTitle}</h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
                Build a polished event page, choose whether it is paid or free, and keep everything ready for registrations.
              </p>
            </div>
          </div>

          <div className="space-y-2 text-sm text-muted-foreground sm:text-right">
            {adminData && (
              <p>
                Signed in as <span className="font-medium text-foreground">{adminData.name}</span>
              </p>
            )}
            <p>{helperCopy}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="border-border/70 bg-background/90 shadow-sm">
            <CardHeader>
              <CardTitle>Event Details</CardTitle>
              <CardDescription>Set the main information attendees will see first.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="name">Event Name</Label>
                  <Input id="name" name="name" value={formData.name} onChange={handleInputChange} required className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input id="location" name="location" value={formData.location} onChange={handleInputChange} required className="mt-2" />
                </div>
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  rows={5}
                  value={formData.description}
                  onChange={handleInputChange}
                  className="mt-2"
                  placeholder="Tell attendees what makes this event worth showing up for."
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <Label htmlFor="eventDate">Event Date & Time</Label>
                  <Input id="eventDate" name="eventDate" type="datetime-local" value={formData.eventDate} onChange={handleInputChange} required className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="maxAttendees">Capacity</Label>
                  <Input id="maxAttendees" name="maxAttendees" type="number" min="1" value={formData.maxAttendees} onChange={handleInputChange} required className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="currency">Currency</Label>
                  <select
                    id="currency"
                    name="currency"
                    value={formData.currency}
                    onChange={handleInputChange}
                    className="mt-2 flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs"
                  >
                    {CURRENCIES.map((currency) => (
                      <option key={currency} value={currency}>
                        {currency}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 bg-background/90 shadow-sm">
            <CardHeader>
              <CardTitle>Pricing Setup</CardTitle>
              <CardDescription>Choose whether this event should take payments or just collect registrations.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPricingMode('PAID')}
                  className={`rounded-2xl border p-5 text-left transition ${formData.pricingMode === 'PAID' ? 'border-primary bg-primary/5 shadow-sm' : 'border-border hover:border-primary/40'}`}
                >
                  <div className="mb-3 flex items-center gap-3">
                    <div className="rounded-full bg-primary/10 p-2 text-primary">
                      <CreditCard className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">Paid Event</p>
                      <p className="text-sm text-muted-foreground">Sell ticket tiers and collect proof of payment.</p>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPricingMode('FREE')}
                  className={`rounded-2xl border p-5 text-left transition ${formData.pricingMode === 'FREE' ? 'border-primary bg-primary/5 shadow-sm' : 'border-border hover:border-primary/40'}`}
                >
                  <div className="mb-3 flex items-center gap-3">
                    <div className="rounded-full bg-emerald-100 p-2 text-emerald-700">
                      <Gift className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">Free Event</p>
                      <p className="text-sm text-muted-foreground">Attendees only fill the registration form to reserve a seat.</p>
                    </div>
                  </div>
                </button>
              </div>

              <Alert className="border-primary/20 bg-primary/5">
                <AlertDescription>{helperCopy}</AlertDescription>
              </Alert>
            </CardContent>
          </Card>

          {formData.pricingMode === 'PAID' && (
            <>
              <Card className="border-border/70 bg-background/90 shadow-sm">
                <CardHeader>
                  <CardTitle>Payment Details</CardTitle>
                  <CardDescription>Add the bank account attendees should pay into.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <Label htmlFor="bankName">Bank Name</Label>
                    <Input id="bankName" name="bankName" value={formData.bankName} onChange={handleInputChange} className="mt-2" required={formData.pricingMode === 'PAID'} />
                  </div>
                  <div>
                    <Label htmlFor="accountNumber">Account Number</Label>
                    <Input id="accountNumber" name="accountNumber" value={formData.accountNumber} onChange={handleInputChange} className="mt-2" required={formData.pricingMode === 'PAID'} />
                  </div>
                  <div>
                    <Label htmlFor="accountName">Account Name</Label>
                    <Input id="accountName" name="accountName" value={formData.accountName} onChange={handleInputChange} className="mt-2" required={formData.pricingMode === 'PAID'} />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/70 bg-background/90 shadow-sm">
                <CardHeader>
                  <CardTitle>Ticket Types</CardTitle>
                  <CardDescription>Create the ticket packages you want to sell for this event.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div>
                    <Label className="mb-3 block">Select ticket types</Label>
                    <div className="flex flex-wrap gap-2">
                      {TICKET_TYPES.map((type) => {
                        const isActive = selectedTicketTypes.some((ticket) => ticket.name === type)
                        return (
                          <Badge
                            key={type}
                            variant={isActive ? 'default' : 'outline'}
                            className="cursor-pointer px-3 py-2 text-sm"
                            onClick={() => toggleTicketType(type)}
                          >
                            {type}
                          </Badge>
                        )
                      })}
                    </div>
                  </div>

                  {selectedTicketTypes.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                      Add at least one ticket type for a paid event.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {selectedTicketTypes.map((ticket, index) => (
                        <div key={ticket.name} className="rounded-2xl border border-border p-4">
                          <div className="mb-4 flex items-center justify-between">
                            <div>
                              <h3 className="font-semibold text-foreground">{ticket.name}</h3>
                              <p className="text-sm text-muted-foreground">Configure pricing and limits for this package.</p>
                            </div>
                            <Button type="button" variant="ghost" size="icon" onClick={() => removeTicketType(index)}>
                              <X className="h-4 w-4" />
                            </Button>
                          </div>

                          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <div>
                              <Label>Description</Label>
                              <Input value={ticket.description} onChange={(e) => updateTicketType(index, 'description', e.target.value)} className="mt-2" />
                            </div>
                            <div>
                              <Label>Regular Price ({formData.currency})</Label>
                              <Input type="number" min="0" step="0.01" value={ticket.regularPrice} onChange={(e) => updateTicketType(index, 'regularPrice', e.target.value)} className="mt-2" />
                            </div>
                            <div>
                              <Label>Quantity</Label>
                              <Input type="number" min="1" value={ticket.quantity} onChange={(e) => updateTicketType(index, 'quantity', e.target.value)} className="mt-2" placeholder="Unlimited if empty" />
                            </div>
                            <div>
                              <Label>Early Bird Price</Label>
                              <Input type="number" min="0" step="0.01" value={ticket.earlyBirdPrice} onChange={(e) => updateTicketType(index, 'earlyBirdPrice', e.target.value)} className="mt-2" placeholder="Optional" />
                            </div>
                            <div>
                              <Label>Early Bird Deadline</Label>
                              <Input type="datetime-local" value={ticket.earlyBirdDeadline} onChange={(e) => updateTicketType(index, 'earlyBirdDeadline', e.target.value)} className="mt-2" />
                            </div>
                            <div>
                              <Label>Regular Deadline</Label>
                              <Input type="datetime-local" value={ticket.regularDeadline} onChange={(e) => updateTicketType(index, 'regularDeadline', e.target.value)} className="mt-2" />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}

          <Card className="border-border/70 bg-background/90 shadow-sm">
            <CardHeader>
              <CardTitle>Event Flyer</CardTitle>
              <CardDescription>Upload a hero image to make the event card and detail page more compelling.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-3xl border-2 border-dashed border-border p-5 sm:p-8">
                {flyerPreview ? (
                  <div className="space-y-4">
                    <div className="relative overflow-hidden rounded-2xl">
                      <img
                        src={flyerPreview}
                        alt="Event flyer preview"
                        className={`h-52 w-full object-cover sm:h-80 ${uploadingFlyer ? 'opacity-50' : ''}`}
                      />
                      {uploadingFlyer && <div className="absolute inset-0 flex items-center justify-center"><div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary" /></div>}
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setFlyerPreview(null)
                        setFormData((prev) => ({ ...prev, flyerUrl: '' }))
                      }}
                      disabled={uploadingFlyer}
                    >
                      Remove Image
                    </Button>
                  </div>
                ) : (
                  <label className="flex cursor-pointer flex-col items-center justify-center gap-3 py-10 text-center">
                    <div className="rounded-full bg-primary/10 p-3 text-primary">
                      <Upload className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{uploadingFlyer ? 'Uploading flyer...' : 'Click to upload event flyer'}</p>
                      <p className="text-sm text-muted-foreground">PNG and JPG supported up to 5MB.</p>
                    </div>
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" disabled={uploadingFlyer} />
                  </label>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={loading || uploadingFlyer}>
                <Save className="mr-2 h-4 w-4" />
                {loading ? 'Saving...' : submitLabel}
              </Button>
              <Button type="button" variant="outline" onClick={() => router.push('/admin')}>
                Back to Dashboard
              </Button>
            </div>

            {isEditMode && (
              <Button type="button" variant="destructive" onClick={handleDelete} disabled={loading}>
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Event
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
