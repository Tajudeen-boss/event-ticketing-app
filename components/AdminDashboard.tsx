'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { Eye, LogOut, Loader2, Check, X, Ticket } from 'lucide-react'
import { format } from 'date-fns'

interface Attendee {
  id: string
  email: string
  firstName: string
  lastName: string
  phoneNumber: string
  isVerified: boolean
  verifiedAt?: string
  verificationNotes?: string
  receiptUrl?: string
  ticketGenerated: boolean
  event: {
    id: string
    name: string
  }
}

interface AdminDashboardProps {
  onLogout: () => void
}

interface Ticket {
  ticketCode: string
  qrCode: string
  attendeeId: string
  attendeeEmail: string
  attendeeName: string
  eventName: string
  eventDate: string
}

export function AdminDashboard({ onLogout }: AdminDashboardProps) {
  const [attendees, setAttendees] = useState<Attendee[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedAttendee, setSelectedAttendee] = useState<Attendee | null>(null)
  const [verificationNotes, setVerificationNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<'pending' | 'verified'>('pending')
  const [ticketDialog, setTicketDialog] = useState(false)
  const [generatedTicket, setGeneratedTicket] = useState<Ticket | null>(null)
  const [isGeneratingTicket, setIsGeneratingTicket] = useState(false)

  useEffect(() => {
    fetchAttendees()
  }, [statusFilter])

  const fetchAttendees = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      params.append('status', statusFilter)
      
      const response = await fetch(`/api/admin/attendees?${params}`)
      if (!response.ok) {
        if (response.status === 401) {
          toast.error('Session expired. Please login again.')
          onLogout()
          return
        }
        throw new Error('Failed to fetch attendees')
      }
      const data = await response.json()
      setAttendees(data)
    } catch (error) {
      console.error('Fetch error:', error)
      toast.error('Failed to load attendees')
    } finally {
      setIsLoading(false)
    }
  }

  const handleVerification = async (attendeeId: string, isVerified: boolean) => {
    setIsSubmitting(true)
    try {
      const response = await fetch('/api/admin/attendees', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attendeeId,
          isVerified,
          verificationNotes,
        }),
      })

      if (!response.ok) throw new Error('Update failed')

      toast.success(isVerified ? 'Attendee verified!' : 'Attendee rejected')
      setSelectedAttendee(null)
      setVerificationNotes('')
      fetchAttendees()
    } catch (error) {
      console.error('Verification error:', error)
      toast.error('Failed to update verification status')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleGenerateTicket = async (attendeeId: string) => {
    setIsGeneratingTicket(true)
    try {
      const response = await fetch('/api/admin/generate-ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendeeId }),
      })

      if (!response.ok) throw new Error('Failed to generate ticket')

      const data = await response.json()
      setGeneratedTicket(data.ticket)
      setTicketDialog(true)
      toast.success('Ticket generated successfully!')
      fetchAttendees()
    } catch (error) {
      console.error('Generate ticket error:', error)
      toast.error('Failed to generate ticket')
    } finally {
      setIsGeneratingTicket(false)
    }
  }

  const filteredAttendees = attendees.filter((a) =>
    `${a.firstName} ${a.lastName} ${a.email}`.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <div className="container max-w-6xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-foreground">Admin Dashboard</h1>
            <p className="text-muted-foreground">Manage event registrations and verify payments</p>
          </div>
          <Button variant="outline" onClick={onLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>

        {/* Search and Filter */}
        <Card className="mb-6">
          <CardContent className="pt-6 space-y-4">
            <div className="flex gap-4">
              <Input
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex-1"
              />
            </div>
          </CardContent>
        </Card>

        {/* Ticket Generation Dialog */}
        <Dialog open={ticketDialog} onOpenChange={setTicketDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Ticket Generated</DialogTitle>
              <DialogDescription>
                {generatedTicket?.attendeeName}
              </DialogDescription>
            </DialogHeader>
            {generatedTicket && (
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-medium mb-2">QR Code:</p>
                  <img src={generatedTicket.qrCode} alt="QR Code" className="w-full border rounded" />
                </div>
                <div className="bg-muted p-3 rounded">
                  <p className="text-xs text-muted-foreground">Ticket Code</p>
                  <p className="font-mono font-bold">{generatedTicket.ticketCode}</p>
                </div>
                <div className="text-sm">
                  <p className="text-muted-foreground">Event: {generatedTicket.eventName}</p>
                  <p className="text-muted-foreground">Date: {format(new Date(generatedTicket.eventDate), 'MMM dd, yyyy')}</p>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button onClick={() => setTicketDialog(false)}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Attendees Table */}
        <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as 'pending' | 'verified')}>
          <TabsList className="grid w-full max-w-sm grid-cols-3">
            <TabsTrigger value="pending">Pending Verification</TabsTrigger>
            <TabsTrigger value="verified">Verified</TabsTrigger>
          </TabsList>

          <TabsContent value={statusFilter} className="space-y-4 mt-6">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredAttendees.length === 0 ? (
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground text-center">
                    {statusFilter === 'pending' ? 'No pending verifications' : 'No verified attendees'}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredAttendees.map((attendee) => (
                  <Card key={attendee.id}>
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold">
                              {attendee.firstName} {attendee.lastName}
                            </h3>
                            {attendee.isVerified && (
                              <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100">
                                <Check className="h-3 w-3 mr-1" />
                                Verified
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">{attendee.email}</p>
                          <p className="text-sm text-muted-foreground">Event: {attendee.event.name}</p>
                          <p className="text-sm text-muted-foreground">Phone: {attendee.phoneNumber}</p>
                          {attendee.verificationNotes && (
                            <p className="text-sm mt-2 p-2 bg-muted rounded">
                              <strong>Notes:</strong> {attendee.verificationNotes}
                            </p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          {attendee.receiptUrl && (
                            <a
                              href={attendee.receiptUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1 px-3 py-2 text-sm border rounded hover:bg-muted"
                            >
                              <Eye className="h-4 w-4" />
                              Receipt
                            </a>
                          )}
                          {attendee.isVerified && !attendee.ticketGenerated && (
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => handleGenerateTicket(attendee.id)}
                              disabled={isGeneratingTicket}
                            >
                              {isGeneratingTicket ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-1" />
                              ) : (
                                <Ticket className="h-4 w-4 mr-1" />
                              )}
                              Generate Ticket
                            </Button>
                          )}
                          {attendee.ticketGenerated && (
                            <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100">
                              <Ticket className="h-3 w-3 mr-1" />
                              Ticket Sent
                            </Badge>
                          )}
                          {!attendee.isVerified && (
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setSelectedAttendee(attendee)
                                    setVerificationNotes('')
                                  }}
                                >
                                  Review
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Verify Attendee</DialogTitle>
                                  <DialogDescription>
                                    {attendee.firstName} {attendee.lastName} ({attendee.email})
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4">
                                  {attendee.receiptUrl && (
                                    <div>
                                      <p className="text-sm font-medium mb-2">Receipt Preview:</p>
                                      {attendee.receiptUrl.endsWith('.pdf') ? (
                                        <a
                                          href={attendee.receiptUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-sm text-primary hover:underline"
                                        >
                                          View PDF Receipt
                                        </a>
                                      ) : (
                                        <img
                                          src={attendee.receiptUrl}
                                          alt="Receipt"
                                          className="max-w-xs rounded border"
                                        />
                                      )}
                                    </div>
                                  )}
                                  <div>
                                    <label className="text-sm font-medium">Notes (optional)</label>
                                    <Textarea
                                      placeholder="Add verification notes..."
                                      value={verificationNotes}
                                      onChange={(e) => setVerificationNotes(e.target.value)}
                                      className="mt-2"
                                    />
                                  </div>
                                </div>
                                <DialogFooter>
                                  <Button
                                    variant="outline"
                                    onClick={() => handleVerification(attendee.id, false)}
                                    disabled={isSubmitting}
                                  >
                                    <X className="mr-2 h-4 w-4" />
                                    Reject
                                  </Button>
                                  <Button
                                    onClick={() => handleVerification(attendee.id, true)}
                                    disabled={isSubmitting}
                                  >
                                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    <Check className="mr-2 h-4 w-4" />
                                    Verify
                                  </Button>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
