'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Upload, Plus, X, AlertCircle } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'

interface TicketType {
  name: string
  description: string
  earlyBirdPrice: string
  earlyBirdDeadline: string
  regularPrice: string
  regularDeadline: string
  quantity: string
}

const TICKET_TYPES = ['VIP', 'VVIP', 'Regular', 'OnSite', 'Remote', 'Table of 5']
const CURRENCIES = ['USD', 'NGN', 'GBP']

export default function CreateEventPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [isAuthenticating, setIsAuthenticating] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [adminData, setAdminData] = useState<{ name: string; email: string } | null>(null)
  const [flyerPreview, setFlyerPreview] = useState<string | null>(null)
  const [uploadingFlyer, setUploadingFlyer] = useState(false)
  const [selectedTicketTypes, setSelectedTicketTypes] = useState<TicketType[]>([])

  useEffect(() => {
    // Check if user is authenticated by attempting to fetch admin session
    checkAuthentication()
  }, [])

  const checkAuthentication = async () => {
    try {
      const response = await fetch('/api/admin/session', { method: 'GET' })
      if (response.ok) {
        const data = await response.json()
        setAdminData(data)
        setIsAuthenticated(true)
      } else {
        setIsAuthenticated(false)
        // Redirect to login after a short delay
        setTimeout(() => {
          router.push('/admin/login')
        }, 500)
      }
    } catch {
      setIsAuthenticated(false)
      setTimeout(() => {
        router.push('/admin/login')
      }, 500)
    } finally {
      setIsAuthenticating(false)
    }
  }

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
  })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setUploadingFlyer(true)
      // Preview locally first
      const reader = new FileReader()
      reader.onloadend = () => {
        setFlyerPreview(reader.result as string)
      }
      reader.readAsDataURL(file)

      // Upload to Cloudinary
      try {
        const formData = new FormData()
        formData.append('file', file)

        const response = await fetch('/api/upload-flyer', {
          method: 'POST',
          body: formData,
        })

        const data = await response.json()

        if (!response.ok) {
          toast.error(data.error || 'Failed to upload flyer')
          setFlyerPreview(null)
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
        setFlyerPreview(null)
      } finally {
        setUploadingFlyer(false)
      }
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
          description: `${typeName} ticket type`,
          earlyBirdPrice: '',
          earlyBirdDeadline: '',
          regularPrice: '0',
          regularDeadline: '',
          quantity: '',
        },
      ])
    }
  }

  const updateTicketType = (index: number, field: keyof TicketType, value: string) => {
    const updated = [...selectedTicketTypes]
    updated[index] = { ...updated[index], [field]: value }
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
          maxAttendees: Number(formData.maxAttendees),
          ticketTypes: selectedTicketTypes.map((t) => ({
            name: t.name,
            description: t.description,
            earlyBirdPrice: t.earlyBirdPrice ? Number(t.earlyBirdPrice) : null,
            earlyBirdDeadline: t.earlyBirdDeadline || null,
            regularPrice: Number(t.regularPrice),
            regularDeadline: t.regularDeadline || null,
            quantity: t.quantity ? Number(t.quantity) : null,
          })),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        toast.error(data.error || 'Failed to create event')
        return
      }

      toast.success('Event created successfully!')

      setTimeout(() => {
        router.push(`/admin?event=${data.id}`)
      }, 1000)
    } catch (error) {
      console.error('Error creating event:', error)
      toast.error('Error creating event. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (isAuthenticating) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Checking authentication...</p>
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
              <AlertDescription>
                You must be logged in as an organizer to create events.
              </AlertDescription>
            </Alert>
            <Button
              onClick={() => router.push('/admin/login')}
              className="w-full mt-4"
            >
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl xs:text-3xl sm:text-4xl font-bold text-foreground mb-2">Create New Event</h1>
          <p className="text-xs xs:text-sm text-muted-foreground mb-4">
            Set up your event details, pricing, ticket types, and event flyer
          </p>
          {adminData && (
            <Alert className="bg-blue-50 border-blue-200 text-xs sm:text-sm">
              <AlertDescription className="text-blue-900">
                Creating event as <strong>{adminData.name}</strong> ({adminData.email})
              </AlertDescription>
            </Alert>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
          {/* Event Basic Info */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg sm:text-2xl">Event Details</CardTitle>
              <CardDescription className="text-xs sm:text-sm">Basic information about your event</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <Label htmlFor="eventDate" className="text-foreground text-sm">
                    Event Date & Time *
                  </Label>
                  <Input
                    id="eventDate"
                    name="eventDate"
                    type="datetime-local"
                    value={formData.eventDate}
                    onChange={handleInputChange}
                    required
                    className="mt-1 bg-background border-border text-foreground text-sm"
                  />
                </div>
                <div>
                  <Label htmlFor="maxAttendees" className="text-foreground text-sm">
                    Total Ticket Number (Max Attendees)
                  </Label>
                  <Input
                    id="maxAttendees"
                    name="maxAttendees"
                    type="number"
                    value={formData.maxAttendees}
                    onChange={handleInputChange}
                    className="mt-1 bg-background border-border text-foreground text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="currency" className="text-foreground text-sm">
                    Currency *
                  </Label>
                  <select
                    id="currency"
                    name="currency"
                    value={formData.currency}
                    onChange={handleInputChange}
                    className="mt-1 w-full px-3 py-2 bg-background border border-border rounded-md text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {CURRENCIES.map((curr) => (
                      <option key={curr} value={curr}>
                        {curr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Details */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg sm:text-2xl">Payment Details</CardTitle>
              <CardDescription className="text-xs sm:text-sm">Add bank details for ticket payments</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                <div>
                  <Label htmlFor="bankName" className="text-foreground">
                    Bank Name
                  </Label>
                  <Input
                    id="bankName"
                    name="bankName"
                    placeholder="e.g., First Bank"
                    value={formData.bankName}
                    onChange={handleInputChange}
                    className="mt-1 bg-background border-border text-foreground"
                  />
                </div>
                <div>
                  <Label htmlFor="accountNumber" className="text-foreground">
                    Account Number
                  </Label>
                  <Input
                    id="accountNumber"
                    name="accountNumber"
                    placeholder="e.g., 1234567890"
                    value={formData.accountNumber}
                    onChange={handleInputChange}
                    className="mt-1 bg-background border-border text-foreground"
                  />
                </div>
                <div>
                  <Label htmlFor="accountName" className="text-foreground">
                    Account Name
                  </Label>
                  <Input
                    id="accountName"
                    name="accountName"
                    placeholder="e.g., John Doe"
                    value={formData.accountName}
                    onChange={handleInputChange}
                    className="mt-1 bg-background border-border text-foreground"
                  />
                </div>
              </div>
            </CardContent>
          </Card>



          {/* Flyer/Image */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg sm:text-2xl">Event Flyer</CardTitle>
              <CardDescription className="text-xs sm:text-sm">Upload a promotional image for your event</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border-2 border-dashed border-border rounded-lg p-4 sm:p-8">
                {flyerPreview ? (
                  <div className="space-y-3 sm:space-y-4">
                    <div className="relative">
                      <img
                        src={flyerPreview}
                        alt="Event flyer preview"
                        className={`w-full h-40 sm:h-64 object-cover rounded-lg ${uploadingFlyer ? 'opacity-50' : ''}`}
                      />
                      {uploadingFlyer && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="animate-spin rounded-full h-8 sm:h-12 w-8 sm:w-12 border-b-2 border-primary"></div>
                        </div>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setFlyerPreview(null)
                        setFormData((prev) => ({ ...prev, flyerUrl: '' }))
                      }}
                      className="w-full text-xs sm:text-sm"
                      disabled={uploadingFlyer}
                    >
                      Remove Image
                    </Button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center cursor-pointer">
                    <Upload className="h-6 sm:h-8 w-6 sm:w-8 text-muted-foreground mb-2" />
                    <span className="text-xs sm:text-sm font-medium text-foreground mb-1 text-center">
                      {uploadingFlyer ? 'Uploading...' : 'Click to upload flyer'}
                    </span>
                    <span className="text-xs text-muted-foreground text-center">
                      PNG, JPG up to 5MB
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      required={!flyerPreview}
                      disabled={uploadingFlyer}
                    />
                  </label>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Ticket Types */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-lg sm:text-2xl">Ticket Types</CardTitle>
              <CardDescription className="text-xs sm:text-sm">Configure different ticket categories</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-foreground text-sm mb-3 block">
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
                      className="cursor-pointer px-2 sm:px-3 py-1 sm:py-2 text-xs sm:text-sm"
                      onClick={() => addTicketType(type)}
                    >
                      {type}
                    </Badge>
                  ))}
                </div>
              </div>

              {selectedTicketTypes.length > 0 && (
                <div className="space-y-3 sm:space-y-4">
                  <Label className="text-foreground text-sm">Ticket Type Details</Label>
                  {selectedTicketTypes.map((ticket, index) => (
                    <div key={index} className="border border-border rounded-lg p-3 sm:p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-sm text-foreground">{ticket.name}</h4>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeTicketType(index)}
                          className="h-8 w-8 p-0"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        <div>
                          <Label className="text-sm text-muted-foreground">
                            Early Bird Price ({formData.currency})
                          </Label>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="Optional"
                            value={ticket.earlyBirdPrice}
                            onChange={(e) =>
                              updateTicketType(index, 'earlyBirdPrice', e.target.value)
                            }
                            className="mt-1 bg-background border-border text-foreground"
                          />
                        </div>
                        <div>
                          <Label className="text-sm text-muted-foreground">
                            Early Bird Deadline
                          </Label>
                          <Input
                            type="datetime-local"
                            value={ticket.earlyBirdDeadline}
                            onChange={(e) =>
                              updateTicketType(index, 'earlyBirdDeadline', e.target.value)
                            }
                            className="mt-1 bg-background border-border text-foreground"
                          />
                        </div>
                        <div>
                          <Label className="text-sm text-muted-foreground">
                            Regular Price * ({formData.currency})
                          </Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={ticket.regularPrice}
                            onChange={(e) =>
                              updateTicketType(index, 'regularPrice', e.target.value)
                            }
                            required
                            className="mt-1 bg-background border-border text-foreground"
                          />
                        </div>
                        <div>
                          <Label className="text-sm text-muted-foreground">
                            Regular Deadline
                          </Label>
                          <Input
                            type="datetime-local"
                            value={ticket.regularDeadline}
                            onChange={(e) =>
                              updateTicketType(index, 'regularDeadline', e.target.value)
                            }
                            className="mt-1 bg-background border-border text-foreground"
                          />
                        </div>
                        <div>
                          <Label className="text-sm text-muted-foreground">
                            Quantity Available (Optional)
                          </Label>
                          <Input
                            type="number"
                            placeholder="Unlimited if empty"
                            value={ticket.quantity}
                            onChange={(e) =>
                              updateTicketType(index, 'quantity', e.target.value)
                            }
                            className="mt-1 bg-background border-border text-foreground"
                          />
                        </div>
                        <div>
                          <Label className="text-sm text-muted-foreground">
                            Description
                          </Label>
                          <Input
                            placeholder="Brief description"
                            value={ticket.description}
                            onChange={(e) =>
                              updateTicketType(index, 'description', e.target.value)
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
              disabled={loading || uploadingFlyer || selectedTicketTypes.length === 0}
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
