'use client'

import { useState, useEffect, useRef, useCallback, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { PaymentModal } from '@/components/PaymentModal'
import { QRCodeModal } from '@/components/QRCodeModal'
import jsQR from 'jsqr'
import {
  CheckCircle2,
  XCircle,
  Clock,
  LogOut,
  RefreshCw,
  Loader2,
  Camera,
  ScanLine,
  Users,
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

interface CheckInEntry {
  name: string
  email: string
  ticketCode: string
  time: Date
  alreadyCheckedIn: boolean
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
    if (eventId === null) {
      router.push('/admin')
    }
  }, [eventId, router])

  // ── Registration state ──────────────────────────────────────────────────────
  const [isLoading, setIsLoading] = useState(true)
  const [isFetching, setIsFetching] = useState(false)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [event, setEvent] = useState<Event | null>(null)
  const [registrations, setRegistrations] = useState<Attendee[]>([])
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, checkedIn: 0 })
  const [activeTab, setActiveTab] = useState('pending')

  // ── Check-in scanner state ──────────────────────────────────────────────────
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animFrameRef = useRef<number | null>(null)
  const processingRef = useRef(false)
  const [isCameraActive, setIsCameraActive] = useState(false)
  const [isCheckingIn, setIsCheckingIn] = useState(false)
  const [manualInput, setManualInput] = useState('')
  const [ticketCodeInput, setTicketCodeInput] = useState('')
  const [lastResult, setLastResult] = useState<{
    success: boolean
    alreadyCheckedIn: boolean
    message: string
    attendee?: { name: string; email: string; ticketCode: string; checkedInAt?: Date }
  } | null>(null)
  const [recentCheckIns, setRecentCheckIns] = useState<CheckInEntry[]>([])
  const [sessionCheckedIn, setSessionCheckedIn] = useState(0)

  // Stop camera when leaving check-in tab
  useEffect(() => {
    if (activeTab !== 'checkin') {
      stopCamera()
    }
  }, [activeTab])

  // Cleanup camera on unmount
  useEffect(() => {
    return () => { stopCamera() }
  }, [])

  // ── Data loading ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (eventId) loadData()
  }, [eventId])

  const loadData = async (silent = false) => {
    try {
      if (!silent) setIsLoading(true)
      setIsFetching(true)

      const response = await fetch(`/api/registrations?eventId=${eventId}`)
      if (!response.ok) {
        if (response.status === 401) { router.push('/admin/login'); return }
        throw new Error('Failed to load registrations')
      }
      const data = await response.json()
      setRegistrations(data.registrations)
      setStats(data.stats)

      const eventResponse = await fetch(`/api/events/${eventId}`)
      if (eventResponse.ok) setEvent(await eventResponse.json())
    } catch (error) {
      console.error('[v0] Load error:', error)
      toast.error('Failed to load dashboard data')
    } finally {
      setIsLoading(false)
      setIsFetching(false)
    }
  }

  // ── Registration handlers ───────────────────────────────────────────────────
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
      setLoadingId(null)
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
    stopCamera()
    try {
      await fetch('/api/admin/logout', { method: 'POST' })
      router.push('/admin/login')
    } catch (error) {
      console.error('[v0] Logout error:', error)
    }
  }

  // ── Camera / QR scanning ────────────────────────────────────────────────────
  const stopCamera = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = null
    }
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream
      stream.getTracks().forEach((t) => t.stop())
      videoRef.current.srcObject = null
    }
    setIsCameraActive(false)
  }, [])

  const scanFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return
    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx || video.readyState !== video.HAVE_ENOUGH_DATA) {
      animFrameRef.current = requestAnimationFrame(scanFrame)
      return
    }
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    ctx.drawImage(video, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const code = jsQR(imageData.data, imageData.width, imageData.height)
    if (code && !processingRef.current) {
      processQRCode(code.data)
    } else {
      animFrameRef.current = requestAnimationFrame(scanFrame)
    }
  }, [])

  const startCamera = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        toast.error('Camera access is not supported in this browser.')
        return
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })
      if (!videoRef.current) return
      const video = videoRef.current
      video.srcObject = stream
      // Wait for enough data then explicitly play (required on iOS/Android)
      video.onloadedmetadata = async () => {
        try {
          await video.play()
        } catch {
          // play() may throw if already playing — safe to ignore
        }
        setIsCameraActive(true)
        animFrameRef.current = requestAnimationFrame(scanFrame)
      }
    } catch (error) {
      console.error('[v0] Camera error:', error)
      toast.error('Unable to access camera. Please check permissions.')
    }
  }

  const processQRCode = async (qrData: string) => {
    if (processingRef.current || isCheckingIn) return
    processingRef.current = true
    setIsCheckingIn(true)

    try {
      const response = await fetch('/api/checkin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrData, eventId }),
      })
      const data = await response.json()

      if (!response.ok) {
        setLastResult({ success: false, alreadyCheckedIn: false, message: data.error || 'Check-in failed' })
        toast.error(data.error || 'Invalid QR code')
        // Resume scanning after error
        setTimeout(() => {
          processingRef.current = false
          animFrameRef.current = requestAnimationFrame(scanFrame)
        }, 2000)
        return
      }

      const alreadyCheckedIn = data.message === 'Already checked in'
      setLastResult({
        success: true,
        alreadyCheckedIn,
        message: alreadyCheckedIn ? 'Already checked in' : 'Check-in successful!',
        attendee: data.attendee,
      })

      if (!alreadyCheckedIn) {
        setSessionCheckedIn((p) => p + 1)
        setStats((prev) => ({ ...prev, checkedIn: prev.checkedIn + 1 }))
        toast.success(`${data.attendee.name} checked in!`)
        if (data.attendee) {
          setRecentCheckIns((prev) => [
            {
              name: data.attendee.name,
              email: data.attendee.email,
              ticketCode: data.attendee.ticketCode,
              time: new Date(),
              alreadyCheckedIn: false,
            },
            ...prev.slice(0, 9),
          ])
        }
      } else {
        toast.warning(`${data.attendee?.name} is already checked in`)
      }

      setManualInput('')

      // Resume scanning after 2.5 s
      setTimeout(() => {
        processingRef.current = false
        animFrameRef.current = requestAnimationFrame(scanFrame)
      }, 2500)
    } catch (error) {
      console.error('[v0] Check-in error:', error)
      setLastResult({ success: false, alreadyCheckedIn: false, message: 'An error occurred. Please try again.' })
      toast.error('An error occurred during check-in')
      setTimeout(() => {
        processingRef.current = false
        animFrameRef.current = requestAnimationFrame(scanFrame)
      }, 2000)
    } finally {
      setIsCheckingIn(false)
    }
  }

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (manualInput.trim()) {
      stopCamera()
      processQRCode(manualInput.trim())
    }
  }

  const handleTicketCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const code = ticketCodeInput.trim().toUpperCase()
    if (!code || isCheckingIn) return

    setIsCheckingIn(true)
    try {
      const response = await fetch('/api/checkin/by-ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketCode: code, eventId }),
      })
      const data = await response.json()

      if (!response.ok) {
        setLastResult({ success: false, alreadyCheckedIn: false, message: data.error || 'Check-in failed' })
        toast.error(data.error || 'Ticket not found')
        return
      }

      const alreadyCheckedIn = data.message === 'Already checked in'
      setLastResult({
        success: true,
        alreadyCheckedIn,
        message: alreadyCheckedIn ? 'Already checked in' : 'Check-in successful!',
        attendee: data.attendee,
      })

      if (!alreadyCheckedIn) {
        setSessionCheckedIn((p) => p + 1)
        setStats((prev) => ({ ...prev, checkedIn: prev.checkedIn + 1 }))
        toast.success(`${data.attendee.name} checked in!`)
        setRecentCheckIns((prev) => [
          {
            name: data.attendee.name,
            email: data.attendee.email,
            ticketCode: data.attendee.ticketCode,
            time: new Date(),
            alreadyCheckedIn: false,
          },
          ...prev.slice(0, 9),
        ])
      } else {
        toast.warning(`${data.attendee?.name} is already checked in`)
      }

      setTicketCodeInput('')
    } catch (error) {
      console.error('[v0] Ticket code check-in error:', error)
      setLastResult({ success: false, alreadyCheckedIn: false, message: 'An error occurred. Please try again.' })
      toast.error('An error occurred during check-in')
    } finally {
      setIsCheckingIn(false)
    }
  }

  // ── Helpers ─────────────────────────────────────────────────────────────────
  const getFilteredRegistrations = () => {
    switch (activeTab) {
      case 'pending': return registrations.filter((r) => r.status === 'PENDING')
      case 'approved': return registrations.filter((r) => r.status === 'APPROVED')
      case 'rejected': return registrations.filter((r) => r.status === 'REJECTED')
      default: return registrations
    }
  }

  const filteredReg = getFilteredRegistrations()
  const formatTime = (d: Date) => new Date(d).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })
  const formatShortTime = (d: Date) => new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  const checkInPct = stats.approved > 0 ? Math.round((stats.checkedIn / stats.approved) * 100) : 0

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-0 mb-6 sm:mb-8">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl xs:text-3xl sm:text-4xl font-bold text-foreground mb-1 sm:mb-2">Admin Dashboard</h1>
            {event ? (
              <p className="text-xs xs:text-sm text-muted-foreground truncate">
                Managing: <strong>{event.name}</strong> • {new Date(event.eventDate).toLocaleDateString()} • {event.pricingMode === 'FREE' ? 'Free' : 'Paid'} registration
              </p>
            ) : (
              <div className="h-6 w-48 bg-muted animate-pulse rounded" />
            )}
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => { setActiveTab('checkin') }}
              className="text-xs sm:text-sm px-2 sm:px-3 border-blue-300 text-blue-700 hover:bg-blue-50"
            >
              <ScanLine className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Check-in Scanner</span>
              <span className="sm:hidden">Scan</span>
            </Button>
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
                  <CardHeader className="pb-3 h-20 bg-muted/50" />
                  <CardContent className="h-16" />
                </Card>
              ))}
            </div>
            <Card className="animate-pulse">
              <CardHeader className="h-20 bg-muted/50" />
              <CardContent className="h-96" />
            </Card>
          </div>
        ) : (
          <>
            {/* Stats */}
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
                  <div className="text-lg sm:text-2xl font-bold text-yellow-900 dark:text-yellow-100">{stats.pending}</div>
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
                  <div className="text-lg sm:text-2xl font-bold text-green-900 dark:text-green-100">{stats.approved}</div>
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
                  <div className="text-lg sm:text-2xl font-bold text-red-900 dark:text-red-100">{stats.rejected}</div>
                  <p className="text-xs text-red-700 dark:text-red-200">not verified</p>
                </CardContent>
              </Card>

              <Card className="hidden sm:block border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
                <CardHeader className="pb-2 sm:pb-3">
                  <CardTitle className="text-xs sm:text-sm font-medium flex items-center gap-1 sm:gap-2">
                    <Users className="h-3 w-3 sm:h-4 sm:w-4 text-blue-600 flex-shrink-0" />
                    <span className="text-blue-900 dark:text-blue-100 truncate">Checked In</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold text-blue-900 dark:text-blue-100">{stats.checkedIn}</div>
                  <p className="text-xs text-blue-700 dark:text-blue-200">of {stats.approved} approved</p>
                </CardContent>
              </Card>
            </div>

            {/* Main Tabs */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg sm:text-2xl">Event Management</CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Manage registrations and check in attendees on the day of the event.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList className="flex w-full flex-wrap gap-1 h-auto p-1">
                    <TabsTrigger value="pending" className="flex-1 text-xs sm:text-sm py-2 px-1 sm:px-3 whitespace-nowrap">
                      Pending <span className="text-xs ml-1">({stats.pending})</span>
                    </TabsTrigger>
                    <TabsTrigger value="approved" className="flex-1 text-xs sm:text-sm py-2 px-1 sm:px-3 whitespace-nowrap">
                      Approved <span className="text-xs ml-1">({stats.approved})</span>
                    </TabsTrigger>
                    <TabsTrigger value="rejected" className="flex-1 text-xs sm:text-sm py-2 px-1 sm:px-3 whitespace-nowrap">
                      Rejected <span className="text-xs ml-1">({stats.rejected})</span>
                    </TabsTrigger>
                    <TabsTrigger value="all" className="flex-1 text-xs sm:text-sm py-2 px-1 sm:px-3 whitespace-nowrap">
                      All <span className="text-xs ml-1">({stats.total})</span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="checkin"
                      className="flex-1 text-xs sm:text-sm py-2 px-1 sm:px-3 whitespace-nowrap data-[state=active]:bg-blue-600 data-[state=active]:text-white"
                    >
                      <ScanLine className="h-3 w-3 mr-1 inline-block" />
                      Check-in
                    </TabsTrigger>
                  </TabsList>

                  {/* Registration tabs content */}
                  {['pending', 'approved', 'rejected', 'all'].includes(activeTab) && (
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
                                <div className="min-w-0 flex-1">
                                  <h4 className="font-semibold text-sm sm:text-base truncate">
                                    {attendee.firstName} {attendee.lastName}
                                  </h4>
                                  <p className="text-xs sm:text-sm text-muted-foreground truncate">{attendee.email}</p>
                                  <p className="mt-1 text-xs text-muted-foreground">
                                    Registered: {formatTime(attendee.createdAt)}
                                  </p>
                                </div>
                                <div className="flex flex-wrap gap-1 sm:gap-2 mt-2 sm:mt-3">
                                  <Badge variant="outline" className="text-xs">{attendee.ticketType}</Badge>
                                  {attendee.status === 'PENDING' && <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200 text-xs">Pending</Badge>}
                                  {attendee.status === 'APPROVED' && <Badge className="bg-green-100 text-green-800 hover:bg-green-200 text-xs">Approved</Badge>}
                                  {attendee.status === 'REJECTED' && <Badge variant="destructive" className="text-xs">Rejected</Badge>}
                                  {attendee.checkedIn && <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-200 text-xs">Checked In</Badge>}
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
                                      {loadingId === attendee.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3 sm:h-4 sm:w-4" />}
                                      <span className="ml-1 hidden xs:inline">Approve</span>
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      onClick={() => handleReject(attendee.id)}
                                      disabled={loadingId === attendee.id}
                                      className="text-xs sm:text-sm px-2 sm:px-3 h-8 sm:h-9"
                                    >
                                      {loadingId === attendee.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <XCircle className="h-3 w-3 sm:h-4 sm:w-4" />}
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
                  )}

                  {/* ── Check-in Tab ── */}
                  <TabsContent value="checkin" className="mt-4 sm:mt-6">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">

                      {/* Left: Scanner */}
                      <div className="lg:col-span-2 space-y-4">

                        {/* Camera */}
                        <Card>
                          <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                              <Camera className="h-4 w-4 sm:h-5 sm:w-5" />
                              QR Code Scanner
                            </CardTitle>
                            <CardDescription className="text-xs sm:text-sm">
                              Point your camera at an attendee's QR code to check them in
                            </CardDescription>
                          </CardHeader>
                          <CardContent>
                            {!isCameraActive && (
                              <Button onClick={startCamera} size="lg" className="w-full" disabled={isCheckingIn}>
                                <Camera className="h-4 w-4 mr-2" />
                                Start Camera
                              </Button>
                            )}

                            <div className={isCameraActive ? 'space-y-3' : 'hidden'}>
                              <div className="relative bg-black rounded-lg overflow-hidden aspect-square max-h-72 sm:max-h-80">
                                <video
                                  ref={videoRef}
                                  autoPlay
                                  playsInline
                                  muted
                                  className="w-full h-full object-cover"
                                />
                                <canvas ref={canvasRef} className="hidden" />
                                {/* Scan overlay */}
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                  <div className="w-44 h-44 sm:w-52 sm:h-52 relative">
                                    <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-green-400 rounded-tl-sm" />
                                    <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-green-400 rounded-tr-sm" />
                                    <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-green-400 rounded-bl-sm" />
                                    <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-green-400 rounded-br-sm" />
                                    {/* Scanning line */}
                                    <div className="absolute left-1 right-1 h-0.5 bg-green-400/70 animate-scan top-1/2" />
                                  </div>
                                </div>
                                {isCheckingIn && (
                                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                    <div className="bg-white rounded-full p-3">
                                      <Loader2 className="h-6 w-6 text-blue-600 animate-spin" />
                                    </div>
                                  </div>
                                )}
                              </div>
                              <Button onClick={stopCamera} variant="destructive" className="w-full" size="sm">
                                Stop Camera
                              </Button>
                            </div>
                          </CardContent>
                        </Card>

                        {/* Ticket code entry */}
                        <Card>
                          <CardHeader className="pb-3">
                            <CardTitle className="text-sm sm:text-base">Enter Ticket Code</CardTitle>
                            <CardDescription className="text-xs">
                              Type or paste the ticket code from the attendee's email (e.g. 1F35FBC15977CA2A)
                            </CardDescription>
                          </CardHeader>
                          <CardContent>
                            <form onSubmit={handleTicketCodeSubmit} className="flex gap-2">
                              <Input
                                placeholder="e.g. 1F35FBC15977CA2A"
                                value={ticketCodeInput}
                                onChange={(e) => setTicketCodeInput(e.target.value.toUpperCase())}
                                disabled={isCheckingIn}
                                className="text-xs sm:text-sm font-mono tracking-widest uppercase"
                                autoComplete="off"
                                autoCorrect="off"
                                autoCapitalize="characters"
                                spellCheck={false}
                              />
                              <Button
                                type="submit"
                                disabled={isCheckingIn || !ticketCodeInput.trim()}
                                className="shrink-0"
                                size="sm"
                              >
                                {isCheckingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Check In'}
                              </Button>
                            </form>
                          </CardContent>
                        </Card>

                        {/* Raw QR data fallback */}
                        <Card>
                          <CardHeader className="pb-3">
                            <CardTitle className="text-sm sm:text-base">Paste QR Data</CardTitle>
                            <CardDescription className="text-xs">
                              Advanced: paste the raw QR code JSON if the above methods don't work
                            </CardDescription>
                          </CardHeader>
                          <CardContent>
                            <form onSubmit={handleManualSubmit} className="flex gap-2">
                              <Input
                                placeholder="Paste raw QR code data here…"
                                value={manualInput}
                                onChange={(e) => setManualInput(e.target.value)}
                                disabled={isCheckingIn || isCameraActive}
                                className="text-xs sm:text-sm"
                              />
                              <Button
                                type="submit"
                                disabled={isCheckingIn || !manualInput.trim() || isCameraActive}
                                className="shrink-0"
                                size="sm"
                              >
                                {isCheckingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Submit'}
                              </Button>
                            </form>
                          </CardContent>
                        </Card>

                        {/* Last result */}
                        {lastResult && (
                          <Card className={
                            lastResult.alreadyCheckedIn
                              ? 'border-yellow-300 bg-yellow-50 dark:bg-yellow-950 dark:border-yellow-800'
                              : lastResult.success
                                ? 'border-green-300 bg-green-50 dark:bg-green-950 dark:border-green-800'
                                : 'border-red-300 bg-red-50 dark:bg-red-950 dark:border-red-800'
                          }>
                            <CardContent className="pt-4 pb-4">
                              <div className="flex items-start gap-3">
                                {lastResult.alreadyCheckedIn ? (
                                  <Clock className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                                ) : lastResult.success ? (
                                  <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                                ) : (
                                  <XCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                                )}
                                <div>
                                  <p className={`font-semibold text-sm ${
                                    lastResult.alreadyCheckedIn ? 'text-yellow-800 dark:text-yellow-200'
                                    : lastResult.success ? 'text-green-800 dark:text-green-200'
                                    : 'text-red-800 dark:text-red-200'
                                  }`}>
                                    {lastResult.message}
                                  </p>
                                  {lastResult.attendee && (
                                    <div className="mt-1 text-xs text-muted-foreground space-y-0.5">
                                      <p className="font-medium text-foreground">{lastResult.attendee.name}</p>
                                      <p>{lastResult.attendee.email}</p>
                                      {lastResult.attendee.ticketCode && <p>Ticket: {lastResult.attendee.ticketCode}</p>}
                                      {lastResult.attendee.checkedInAt && (
                                        <p>Time: {formatShortTime(lastResult.attendee.checkedInAt)}</p>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        )}
                      </div>

                      {/* Right: Stats + recent */}
                      <div className="space-y-4">
                        {/* Progress card */}
                        <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-sm sm:text-base text-blue-900 dark:text-blue-100 flex items-center gap-2">
                              <Users className="h-4 w-4" />
                              Check-in Progress
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <div>
                              <div className="flex justify-between text-xs mb-1">
                                <span className="text-blue-700 dark:text-blue-300">Checked in</span>
                                <span className="font-bold text-blue-900 dark:text-blue-100">{checkInPct}%</span>
                              </div>
                              <div className="w-full bg-blue-200 dark:bg-blue-800 rounded-full h-2.5">
                                <div
                                  className="bg-blue-600 h-2.5 rounded-full transition-all duration-500"
                                  style={{ width: `${checkInPct}%` }}
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2 pt-1">
                              <div className="bg-white dark:bg-blue-900 rounded-lg p-2 text-center">
                                <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">{stats.checkedIn}</p>
                                <p className="text-xs text-blue-700 dark:text-blue-300">Checked In</p>
                              </div>
                              <div className="bg-white dark:bg-blue-900 rounded-lg p-2 text-center">
                                <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">{stats.approved - stats.checkedIn}</p>
                                <p className="text-xs text-blue-700 dark:text-blue-300">Remaining</p>
                              </div>
                            </div>
                            {sessionCheckedIn > 0 && (
                              <div className="bg-green-100 dark:bg-green-900 rounded-lg p-2 text-center">
                                <p className="text-lg font-bold text-green-800 dark:text-green-100">+{sessionCheckedIn}</p>
                                <p className="text-xs text-green-700 dark:text-green-300">this session</p>
                              </div>
                            )}
                          </CardContent>
                        </Card>

                        {/* Recent check-ins */}
                        {recentCheckIns.length > 0 && (
                          <Card>
                            <CardHeader className="pb-3">
                              <CardTitle className="text-sm sm:text-base">Recent Check-ins</CardTitle>
                              <CardDescription className="text-xs">{recentCheckIns.length} this session</CardDescription>
                            </CardHeader>
                            <CardContent>
                              <div className="space-y-2 max-h-72 overflow-y-auto">
                                {recentCheckIns.map((entry, idx) => (
                                  <div key={idx} className="flex items-center gap-2 p-2 rounded-lg bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800">
                                    <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                                    <div className="min-w-0 flex-1">
                                      <p className="text-xs font-semibold truncate">{entry.name}</p>
                                      <p className="text-xs text-muted-foreground truncate">{entry.email}</p>
                                    </div>
                                    <span className="text-xs text-muted-foreground flex-shrink-0">
                                      {formatShortTime(entry.time)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </CardContent>
                          </Card>
                        )}

                        {recentCheckIns.length === 0 && (
                          <Card className="border-dashed">
                            <CardContent className="pt-6 pb-6 text-center">
                              <ScanLine className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                              <p className="text-xs text-muted-foreground">No check-ins yet this session</p>
                              <p className="text-xs text-muted-foreground">Start the camera to begin scanning</p>
                            </CardContent>
                          </Card>
                        )}
                      </div>
                    </div>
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
