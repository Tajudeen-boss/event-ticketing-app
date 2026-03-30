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
  receiptFileName?: string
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
  pricingMode?: 'PAID' | 'FREE'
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
  const formatRegisteredTime = (dateValue: Date) =>
    new Date(dateValue).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-0 mb-6 sm:mb-8">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl xs:text-3xl sm:text-4xl font-bold text-foreground mb-1 sm:mb-2">Admin Dashboard</h1>
            {event ? (
              <p className="text-xs xs:text-sm text-muted-foreground truncate">
                Managing: <strong>{event.name}</strong> • {new Date(event.eventDate).toLocaleDateString()} • {event.pricingMode === 'FREE' ? 'Free registration' : 'Paid registration'}
              </p>
            ) : (
              <div className="h-6 w-48 bg-muted animate-pulse rounded"></div>
            )}
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadData(true)}
              disabled={isFetching}
              className="text-xs sm:text-sm px-2 sm:px-3"
            >
              <RefreshCw className={`h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2 ${isFetching ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="text-xs sm:text-sm px-2 sm:px-3"
            >
              <LogOut className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-6 sm:space-y-8">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-4">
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
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-4 mb-6 sm:mb-8">
          <Card>
            <CardHeader className="pb-2 sm:pb-3">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Total</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg sm:text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-muted-foreground">registrations</p>
            </CardContent>
          </Card>

          <Card className="border-yellow-200 bg-yellow-50 dark:bg-yellow-950 dark:border-yellow-800">
            <CardHeader className="pb-2 sm:pb-3">
              <CardTitle className="text-xs sm:text-sm font-medium flex items-center gap-1 sm:gap-2">
                <Clock className="h-3 w-3 sm:h-4 sm:w-4 text-yellow-600 flex-shrink-0" />
                <span className="text-yellow-900 dark:text-yellow-100 truncate">Pending</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg sm:text-2xl font-bold text-yellow-900 dark:text-yellow-100">
                {stats.pending}
              </div>
              <p className="text-xs text-yellow-700 dark:text-yellow-200">awaiting approval</p>
            </CardContent>
          </Card>

          <Card className="border-green-200 bg-green-50 dark:bg-green-950 dark:border-green-800">
            <CardHeader className="pb-2 sm:pb-3">
              <CardTitle className="text-xs sm:text-sm font-medium flex items-center gap-1 sm:gap-2">
                <CheckCircle2 className="h-3 w-3 sm:h-4 sm:w-4 text-green-600 flex-shrink-0" />
                <span className="text-green-900 dark:text-green-100 truncate">Approved</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg sm:text-2xl font-bold text-green-900 dark:text-green-100">
                {stats.approved}
              </div>
              <p className="text-xs text-green-700 dark:text-green-200">verified</p>
            </CardContent>
          </Card>

          <Card className="border-red-200 bg-red-50 dark:bg-red-950 dark:border-red-800">
            <CardHeader className="pb-2 sm:pb-3">
              <CardTitle className="text-xs sm:text-sm font-medium flex items-center gap-1 sm:gap-2">
                <XCircle className="h-3 w-3 sm:h-4 sm:w-4 text-red-600 flex-shrink-0" />
                <span className="text-red-900 dark:text-red-100 truncate">Rejected</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg sm:text-2xl font-bold text-red-900 dark:text-red-100">
                {stats.rejected}
              </div>
              <p className="text-xs text-red-700 dark:text-red-200">not verified</p>
            </CardContent>
          </Card>

          <Card className="hidden sm:block lg:block">
            <CardHeader className="pb-2 sm:pb-3">
              <CardTitle className="text-xs sm:text-sm font-medium">Checked In</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg sm:text-2xl font-bold">{stats.checkedIn}</div>
              <p className="text-xs text-muted-foreground">attendees</p>
            </CardContent>
          </Card>
        </div>

        {/* Registrations Tabs */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg sm:text-2xl">Registrations</CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              Review registrations, receipts for paid events, and attendee approval status.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 gap-1 sm:gap-2 h-auto p-1">
                <TabsTrigger value="pending" className="text-xs sm:text-sm py-2 px-1 sm:px-3 whitespace-nowrap">
                  <span className="hidden xs:inline">Pending</span>
                  <span className="inline xs:hidden">P</span>
                  <span className="text-xs ml-1">({stats.pending})</span>
                </TabsTrigger>
                <TabsTrigger value="approved" className="text-xs sm:text-sm py-2 px-1 sm:px-3 whitespace-nowrap">
                  <span className="hidden xs:inline">Approved</span>
                  <span className="inline xs:hidden">A</span>
                  <span className="text-xs ml-1">({stats.approved})</span>
                </TabsTrigger>
                <TabsTrigger value="rejected" className="text-xs sm:text-sm py-2 px-1 sm:px-3 whitespace-nowrap">
                  <span className="hidden xs:inline">Rejected</span>
                  <span className="inline xs:hidden">R</span>
                  <span className="text-xs ml-1">({stats.rejected})</span>
                </TabsTrigger>
                <TabsTrigger value="all" className="text-xs sm:text-sm py-2 px-1 sm:px-3 whitespace-nowrap">
                  <span className="hidden xs:inline">All</span>
                  <span className="inline xs:hidden">∑</span>
                  <span className="text-xs ml-1">({stats.total})</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value={activeTab} className="space-y-3 sm:space-y-4 mt-4 sm:mt-6">
                {filteredReg.length === 0 ? (
                  <div className="text-center py-6 sm:py-8">
                    <p className="text-xs sm:text-sm text-muted-foreground">No registrations found</p>
                  </div>
                ) : (
                  <div className="space-y-3 sm:space-y-4">
                    {filteredReg.map((attendee) => (
                      <div
                        key={attendee.id}
                        className="border rounded-lg p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between hover:bg-accent/50 transition gap-3 sm:gap-0"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start gap-2 sm:gap-3">
                            <div className="min-w-0 flex-1">
                              <h4 className="font-semibold text-sm sm:text-base truncate">
                                {attendee.firstName} {attendee.lastName}
                              </h4>
                              <p className="text-xs sm:text-sm text-muted-foreground truncate">{attendee.email}</p>
                              <p className="mt-1 text-xs text-muted-foreground">
                                Registered: {formatRegisteredTime(attendee.createdAt)}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1 sm:gap-2 mt-2 sm:mt-3">
                            <Badge variant="outline" className="text-xs">{attendee.ticketType}</Badge>
                            {attendee.status === 'PENDING' && (
                              <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200 text-xs">
                                Pending
                              </Badge>
                            )}
                            {attendee.status === 'APPROVED' && (
                              <Badge className="bg-green-100 text-green-800 hover:bg-green-200 text-xs">
                                Approved
                              </Badge>
                            )}
                            {attendee.status === 'REJECTED' && (
                              <Badge variant="destructive" className="text-xs">Rejected</Badge>
                            )}
                            {attendee.checkedIn && (
                              <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-200 text-xs">
                                Checked In
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1 sm:gap-2 flex-shrink-0">
                          {attendee.receiptUrl && (
                            <PaymentModal
                              receiptUrl={attendee.receiptUrl}
                              fileName={attendee.receiptFileName || `${attendee.firstName}-${attendee.lastName}-receipt`}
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
                                className="bg-green-600 hover:bg-green-700 text-xs sm:text-sm px-2 sm:px-3 h-8 sm:h-9"
                                onClick={() => handleApprove(attendee.id)}
                                disabled={loadingId === attendee.id}
                              >
                                {loadingId === attendee.id ? (
                                  <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-3 w-3 sm:h-4 sm:w-4" />
                                )}
                                <span className="ml-1 hidden xs:inline">Approve</span>
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleReject(attendee.id)}
                                disabled={loadingId === attendee.id}
                                className="text-xs sm:text-sm px-2 sm:px-3 h-8 sm:h-9"
                              >
                                {loadingId === attendee.id ? (
                                  <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 animate-spin" />
                                ) : (
                                  <XCircle className="h-3 w-3 sm:h-4 sm:w-4" />
                                )}
                                <span className="ml-1 hidden xs:inline">Reject</span>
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
