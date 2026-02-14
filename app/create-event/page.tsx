'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Upload, Plus, X } from 'lucide-react'

interface TicketType {
  name: string
  price: number
  quantity: number
}

const TICKET_TYPES = ['VIP', 'VVIP', 'Regular', 'OnSite', 'Remote', 'Table of 5']
const CURRENCIES = ['USD', 'NGN', 'GBP']

export default function CreateEventPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [flyerPreview, setFlyerPreview] = useState<string | null>(null)
  const [selectedTicketTypes, setSelectedTicketTypes] = useState<TicketType[]>([])

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    eventDate: '',
    location: '',
    organizerName: '',
    organizerEmail: '',
    earlyBirdPrice: '',
    regularPrice: '',
    earlyBirdDeadline: '',
    currency: 'USD',
    maxAttendees: '500',
    flyerUrl: '',
  })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        const result = reader.result as string
        setFlyerPreview(result)
        setFormData((prev) => ({
          ...prev,
          flyerUrl: result,
        }))
      }
      reader.readAsDataURL(file)
    }
  }

  const addTicketType = (typeName: string) => {
    if (selectedTicketTypes.some((t) => t.name === typeName)) {
      setSelectedTicketTypes(selectedTicketTypes.filter((t) => t.name !== typeName))
    } else {
      setSelectedTicketTypes([
        ...selectedTicketTypes,
        {
          name: typeName,
          price: 0,
          quantity: 100,
        },
      ])
    }
  }

  const updateTicketType = (index: number, field: string, value: string | number) => {
    const updated = [...selectedTicketTypes]
    if (field === 'price' || field === 'quantity') {
      updated[index] = { ...updated[index], [field]: Number(value) }
    } else {
      updated[index] = { ...updated[index], [field]: value }
    }
    setSelectedTicketTypes(updated)
  }

  const removeTicketType = (index: number) => {
    setSelectedTicketTypes(selectedTicketTypes.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          earlyBirdPrice: Number(formData.earlyBirdPrice),
          regularPrice: Number(formData.regularPrice),
          maxAttendees: Number(formData.maxAttendees),
          ticketTypes: selectedTicketTypes.map((t) => ({
            name: t.name,
            price: t.price,
            quantity: t.quantity,
            description: `${t.name} ticket type`,
          })),
        }),
      })

      if (response.ok) {
        const event = await response.json()
        router.push(`/admin?event=${event.id}`)
      } else {
        alert('Failed to create event')
      }
    } catch (error) {
      console.error('Error creating event:', error)
      alert('Error creating event')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Create New Event</h1>
          <p className="text-muted-foreground">
            Set up your event details, pricing, ticket types, and event flyer
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Event Basic Info */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Event Details</CardTitle>
              <CardDescription>Basic information about your event</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name" className="text-foreground">
                    Event Name *
                  </Label>
                  <Input
                    id="name"
                    name="name"
                    placeholder="e.g., Tech Conference 2024"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    className="mt-1 bg-background border-border text-foreground"
                  />
                </div>
                <div>
                  <Label htmlFor="location" className="text-foreground">
                    Location *
                  </Label>
                  <Input
                    id="location"
                    name="location"
                    placeholder="e.g., New York, NY"
                    value={formData.location}
                    onChange={handleInputChange}
                    required
                    className="mt-1 bg-background border-border text-foreground"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="description" className="text-foreground">
                  Description
                </Label>
                <textarea
                  id="description"
                  name="description"
                  placeholder="Describe your event..."
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={4}
                  className="mt-1 w-full px-3 py-2 bg-background border border-border rounded-md text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="eventDate" className="text-foreground">
                    Event Date & Time *
                  </Label>
                  <Input
                    id="eventDate"
                    name="eventDate"
                    type="datetime-local"
                    value={formData.eventDate}
                    onChange={handleInputChange}
                    required
                    className="mt-1 bg-background border-border text-foreground"
                  />
                </div>
                <div>
                  <Label htmlFor="maxAttendees" className="text-foreground">
                    Max Attendees
                  </Label>
                  <Input
                    id="maxAttendees"
                    name="maxAttendees"
                    type="number"
                    value={formData.maxAttendees}
                    onChange={handleInputChange}
                    className="mt-1 bg-background border-border text-foreground"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Organizer Info */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Organizer Information</CardTitle>
              <CardDescription>Your details as the event organizer</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="organizerName" className="text-foreground">
                    Organizer Name *
                  </Label>
                  <Input
                    id="organizerName"
                    name="organizerName"
                    placeholder="Your name or company"
                    value={formData.organizerName}
                    onChange={handleInputChange}
                    required
                    className="mt-1 bg-background border-border text-foreground"
                  />
                </div>
                <div>
                  <Label htmlFor="organizerEmail" className="text-foreground">
                    Organizer Email *
                  </Label>
                  <Input
                    id="organizerEmail"
                    name="organizerEmail"
                    type="email"
                    placeholder="your@email.com"
                    value={formData.organizerEmail}
                    onChange={handleInputChange}
                    required
                    className="mt-1 bg-background border-border text-foreground"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Event Flyer/Image */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Event Flyer</CardTitle>
              <CardDescription>Upload a promotional image for your event</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border-2 border-dashed border-border rounded-lg p-8">
                {flyerPreview ? (
                  <div className="space-y-4">
                    <img
                      src={flyerPreview}
                      alt="Event flyer preview"
                      className="w-full h-64 object-cover rounded-lg"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setFlyerPreview(null)
                        setFormData((prev) => ({ ...prev, flyerUrl: '' }))
                      }}
                      className="w-full"
                    >
                      Remove Image
                    </Button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center cursor-pointer">
                    <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                    <span className="text-sm font-medium text-foreground mb-1">
                      Click to upload flyer
                    </span>
                    <span className="text-xs text-muted-foreground">
                      PNG, JPG up to 5MB
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      required={!flyerPreview}
                    />
                  </label>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Pricing */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Pricing & Currency</CardTitle>
              <CardDescription>Set early bird and regular prices</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="currency" className="text-foreground">
                    Currency *
                  </Label>
                  <select
                    id="currency"
                    name="currency"
                    value={formData.currency}
                    onChange={handleInputChange}
                    className="mt-1 w-full px-3 py-2 bg-background border border-border rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {CURRENCIES.map((curr) => (
                      <option key={curr} value={curr}>
                        {curr}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="earlyBirdPrice" className="text-foreground">
                    Early Bird Price *
                  </Label>
                  <Input
                    id="earlyBirdPrice"
                    name="earlyBirdPrice"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={formData.earlyBirdPrice}
                    onChange={handleInputChange}
                    required
                    className="mt-1 bg-background border-border text-foreground"
                  />
                </div>
                <div>
                  <Label htmlFor="regularPrice" className="text-foreground">
                    Regular Price *
                  </Label>
                  <Input
                    id="regularPrice"
                    name="regularPrice"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={formData.regularPrice}
                    onChange={handleInputChange}
                    required
                    className="mt-1 bg-background border-border text-foreground"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="earlyBirdDeadline" className="text-foreground">
                  Early Bird Deadline *
                </Label>
                <Input
                  id="earlyBirdDeadline"
                  name="earlyBirdDeadline"
                  type="datetime-local"
                  value={formData.earlyBirdDeadline}
                  onChange={handleInputChange}
                  required
                  className="mt-1 bg-background border-border text-foreground"
                />
              </div>
            </CardContent>
          </Card>

          {/* Ticket Types */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Ticket Types</CardTitle>
              <CardDescription>Configure different ticket categories</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-foreground mb-3 block">
                  Select Ticket Types *
                </Label>
                <div className="flex flex-wrap gap-2 mb-4">
                  {TICKET_TYPES.map((type) => (
                    <Badge
                      key={type}
                      variant={
                        selectedTicketTypes.some((t) => t.name === type)
                          ? 'default'
                          : 'outline'
                      }
                      className="cursor-pointer px-3 py-2 text-sm"
                      onClick={() => addTicketType(type)}
                    >
                      {type}
                    </Badge>
                  ))}
                </div>
              </div>

              {selectedTicketTypes.length > 0 && (
                <div className="space-y-4">
                  <Label className="text-foreground">Ticket Type Details</Label>
                  {selectedTicketTypes.map((ticket, index) => (
                    <div key={index} className="border border-border rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-foreground">{ticket.name}</h4>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeTicketType(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="text-sm text-muted-foreground">
                            Price ({formData.currency})
                          </Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={ticket.price}
                            onChange={(e) =>
                              updateTicketType(index, 'price', e.target.value)
                            }
                            className="mt-1 bg-background border-border text-foreground"
                          />
                        </div>
                        <div>
                          <Label className="text-sm text-muted-foreground">
                            Quantity Available
                          </Label>
                          <Input
                            type="number"
                            value={ticket.quantity}
                            onChange={(e) =>
                              updateTicketType(index, 'quantity', e.target.value)
                            }
                            className="mt-1 bg-background border-border text-foreground"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {selectedTicketTypes.length === 0 && (
                <div className="text-center py-6 bg-card/50 rounded-lg border border-dashed border-border">
                  <p className="text-muted-foreground">
                    Select at least one ticket type above
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex gap-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => router.back()}
              disabled={loading}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || selectedTicketTypes.length === 0}
              className="flex-1"
            >
              {loading ? 'Creating...' : 'Create Event'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
