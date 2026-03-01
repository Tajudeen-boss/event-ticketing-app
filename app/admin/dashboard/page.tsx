'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { PaymentModal } from '@/components/PaymentModal'
import { QRCodeModal } from '@/components/QRCodeModal'
import {
  CheckCircle2,
  XCircle,
  Clock,
  LogOut,
  RefreshCw,
  Download,
  Loader2,
  AlertCircle,
} from 'lucide-react'

interface Attendee {
  id: string
  email: string
  firstName: string
  lastName: string
  ticketType: string
  receiptUrl?: string
  qrCodeUrl?: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  checkedIn: boolean
  checkedInAt?: Date
  createdAt: Date
}

interface Event {
  id: string
  name: string
  eventDate: Date
  location: string
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Initializing dashboard...</p>
        </div>
      </div>
    }>
      <AdminDashboardContent />
    </Suspense>
  )
}

function AdminDashboardContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const eventId = searchParams.get('event')

  useEffect(() => {
    // Only redirect if eventId is explicitly missing and we're on the client
    if (eventId === null) {
      router.push('/admin')
    }
  }, [eventId, router])

  const [isLoading, setIsLoading] = useState(true)
  const [isFetching, setIsFetching] = useState(false)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [event, setEvent] = useState<Event | null>(null)
  const [registrations, setRegistrations] = useState<Attendee[]>([])
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    checkedIn: 0,
  })
  const [activeTab, setActiveTab] = useState('pending')

  useEffect(() => {
    if (eventId) {
      loadData()
    }
  }, [eventId])

  const loadData = async (silent = false) => {
    try {
      if (!silent) setIsLoading(true)
      setIsFetching(true)

      // Fetch registrations and stats
      const response = await fetch(`/api/registrations?eventId=${eventId}`)

      if (!response.ok) {
        if (response.status === 401) {
          router.push('/admin/login')
          return
        }
        throw new Error('Failed to load registrations')
      }

      const data = await response.json()
      setRegistrations(data.registrations)
      setStats(data.stats)

      // Fetch event details
      const eventResponse = await fetch(`/api/events/${eventId}`)
      if (eventResponse.ok) {
        const eventData = await eventResponse.json()
        setEvent(eventData)
      }
    } catch (error) {
      console.error('[v0] Load error:', error)
      toast.error('Failed to load dashboard data')
    } finally {
      setIsLoading(false)
      setIsFetching(false)
    }
  }

  const handleApprove = async (attendeeId: string) => {
    try {
      setLoadingId(attendeeId)
      const response = await fetch('/api/registrations/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendeeId, eventId }),
      })

      if (!response.ok) {
        const data = await response.json()
        toast.error(data.error || 'Failed to approve registration')
        return
      }

      toast.success('Registration approved and ticket sent!')

      loadData(true)
    } catch (error) {
      console.error('[v0] Approval error:', error)
      toast.error('Failed to approve registration')
    } finally {
      setIsFetching(false)
    }
  }

  const handleReject = async (attendeeId: string, reason: string = '') => {
    try {
      setLoadingId(attendeeId)
      const response = await fetch('/api/registrations/reject', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendeeId, eventId, reason }),
      })

      if (!response.ok) {
        const data = await response.json()
        toast.error(data.error || 'Failed to reject registration')
        return
      }

      toast.success('Registration rejected')

      loadData(true)
    } catch (error) {
      console.error('[v0] Rejection error:', error)
      toast.error('Failed to reject registration')
    } finally {
      setLoadingId(null)
    }
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' })
      router.push('/admin/login')
    } catch (error) {
      console.error('[v0] Logout error:', error)
    }
  }

  const getFilteredRegistrations = () => {
    switch (activeTab) {
      case 'pending':
        return registrations.filter((r) => r.status === 'PENDING')
      case 'approved':
        return registrations.filter((r) => r.status === 'APPROVED')
      case 'rejected':
        return registrations.filter((r) => r.status === 'REJECTED')
      default:
        return registrations
    }
  }

  const filteredReg = getFilteredRegistrations()

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">Admin Dashboard</h1>
            {event ? (
              <p className="text-muted-foreground">
                Managing: <strong>{event.name}</strong> • {new Date(event.eventDate).toLocaleDateString()}
              </p>
            ) : (
              <div className="h-6 w-48 bg-muted animate-pulse rounded"></div>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadData(true)}
              disabled={isFetching}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader className="pb-3 h-20 bg-muted/50"></CardHeader>
                  <CardContent className="h-16"></CardContent>
                </Card>
              ))}
            </div>
            <Card className="animate-pulse">
              <CardHeader className="h-20 bg-muted/50"></CardHeader>
              <CardContent className="h-96"></CardContent>
            </Card>
          </div>
        ) : (
          <>
            {/* Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-muted-foreground">registrations</p>
            </CardContent>
          </Card>

          <Card className="border-yellow-200 bg-yellow-50 dark:bg-yellow-950 dark:border-yellow-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Clock className="h-4 w-4 text-yellow-600" />
                <span className="text-yellow-900 dark:text-yellow-100">Pending</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">
                {stats.pending}
              </div>
              <p className="text-xs text-yellow-700 dark:text-yellow-200">awaiting approval</p>
            </CardContent>
          </Card>

          <Card className="border-green-200 bg-green-50 dark:bg-green-950 dark:border-green-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <span className="text-green-900 dark:text-green-100">Approved</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-900 dark:text-green-100">
                {stats.approved}
              </div>
              <p className="text-xs text-green-700 dark:text-green-200">verified</p>
            </CardContent>
          </Card>

          <Card className="border-red-200 bg-red-50 dark:bg-red-950 dark:border-red-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <XCircle className="h-4 w-4 text-red-600" />
                <span className="text-red-900 dark:text-red-100">Rejected</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-900 dark:text-red-100">
                {stats.rejected}
              </div>
              <p className="text-xs text-red-700 dark:text-red-200">not verified</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Checked In</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.checkedIn}</div>
              <p className="text-xs text-muted-foreground">attendees</p>
            </CardContent>
          </Card>
        </div>

        {/* Registrations Tabs */}
        <Card>
          <CardHeader>
            <CardTitle>Registrations</CardTitle>
            <CardDescription>
              Manage event registrations and verify payments
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="pending">
                  Pending ({stats.pending})
                </TabsTrigger>
                <TabsTrigger value="approved">
                  Approved ({stats.approved})
                </TabsTrigger>
                <TabsTrigger value="rejected">
                  Rejected ({stats.rejected})
                </TabsTrigger>
                <TabsTrigger value="all">All ({stats.total})</TabsTrigger>
              </TabsList>

              <TabsContent value={activeTab} className="space-y-4 mt-6">
                {filteredReg.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No registrations found</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredReg.map((attendee) => (
                      <div
                        key={attendee.id}
                        className="border rounded-lg p-4 flex items-center justify-between hover:bg-accent/50 transition"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <div>
                              <h4 className="font-semibold">
                                {attendee.firstName} {attendee.lastName}
                              </h4>
                              <p className="text-sm text-muted-foreground">{attendee.email}</p>
                            </div>
                          </div>
                          <div className="flex gap-2 mt-3">
                            <Badge variant="outline">{attendee.ticketType}</Badge>
                            {attendee.status === 'PENDING' && (
                              <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">
                                Pending
                              </Badge>
                            )}
                            {attendee.status === 'APPROVED' && (
                              <Badge className="bg-green-100 text-green-800 hover:bg-green-200">
                                Approved
                              </Badge>
                            )}
                            {attendee.status === 'REJECTED' && (
                              <Badge variant="destructive">Rejected</Badge>
                            )}
                            {attendee.checkedIn && (
                              <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-200">
                                Checked In
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2">
                          {attendee.receiptUrl && (
                            <PaymentModal
                              receiptUrl={attendee.receiptUrl}
                              fileName={`${attendee.firstName}-${attendee.lastName}-receipt`}
                              attendeeName={`${attendee.firstName} ${attendee.lastName}`}
                            />
                          )}

                          {attendee.qrCodeUrl && attendee.status === 'APPROVED' && (
                            <QRCodeModal
                              qrCodeUrl={attendee.qrCodeUrl}
                              attendeeName={`${attendee.firstName} ${attendee.lastName}`}
                              attendeeEmail={attendee.email}
                            />
                          )}

                          {attendee.status === 'PENDING' && (
                            <>
                              <Button
                                size="sm"
                                className="bg-green-600 hover:bg-green-700"
                                onClick={() => handleApprove(attendee.id)}
                                disabled={loadingId === attendee.id}
                              >
                                {loadingId === attendee.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-4 w-4" />
                                )}
                                <span className="ml-1">Approve</span>
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleReject(attendee.id)}
                                disabled={loadingId === attendee.id}
                              >
                                {loadingId === attendee.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <XCircle className="h-4 w-4" />
                                )}
                                <span className="ml-1">Reject</span>
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </>
    )}
  </div>
</div>
  )
}
