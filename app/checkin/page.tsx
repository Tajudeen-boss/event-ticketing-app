'use client'

import { useState, useEffect, useRef } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { CheckCircle2, XCircle, AlertCircle, LogOut, Loader2, Camera } from 'lucide-react'
import jsQR from 'jsqr'

interface CheckInResult {
  success: boolean
  message: string
  attendee?: {
    id: string
    name: string
    email: string
    ticketCode: string
    checkedIn: boolean
    checkedInAt?: Date
  }
}

export default function CheckinPage() {
  const router = useRouter()
  const [eventId, setEventId] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const id = params.get('event')
    if (!id) {
      router.push('/admin')
      return
    }
    setEventId(id)
  }, [router])
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const animationFrameRef = useRef<number | null>(null)

  const [isLoading, setIsLoading] = useState(true)
  const [isCameraActive, setIsCameraActive] = useState(false)
  const [manualQRCode, setManualQRCode] = useState('')
  const [lastCheckIn, setLastCheckIn] = useState<CheckInResult | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [checkedInCount, setCheckedInCount] = useState(0)

  useEffect(() => {
    if (!eventId) {
      router.push('/admin')
      return
    }
    checkAuthentication()
  }, [eventId])

  const checkAuthentication = async () => {
    try {
      const response = await fetch('/api/admin/session')
      if (!response.ok) {
        router.push('/admin/login')
        return
      }
      setIsLoading(false)
    } catch {
      router.push('/admin/login')
    }
  }

  const startCamera = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        toast.error('Camera access is not supported in this browser.')
        return
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })
      if (videoRef.current) {
        const video = videoRef.current
        video.srcObject = stream
        setIsCameraActive(true)

        video.onloadedmetadata = async () => {
          try {
            await video.play()
          } catch (error) {
            console.error('[v0] Video play error:', error)
          }
          scanQRCode()
        }
      }
    } catch (error) {
      console.error('[v0] Camera error:', error)
      toast.error('Unable to access camera. Please check permissions.')
    }
  }

  const stopCamera = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }

    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream
      stream.getTracks().forEach((track) => track.stop())
      videoRef.current.srcObject = null
    }

    setIsCameraActive(false)
  }

  const scanQRCode = () => {
    if (!videoRef.current || !canvasRef.current) return

    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    if (!context) return

    const video = videoRef.current
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    context.drawImage(video, 0, 0)
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height)
    const code = jsQR(imageData.data, canvas.width, canvas.height)

    if (code) {
      handleQRCodeDetected(code.data)
    } else if (video.srcObject) {
      animationFrameRef.current = requestAnimationFrame(scanQRCode)
    }
  }

  const handleQRCodeDetected = (qrData: string) => {
    stopCamera()
    processQRCode(qrData)
  }

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (manualQRCode.trim()) {
      processQRCode(manualQRCode)
    }
  }

  const processQRCode = async (qrData: string) => {
    if (isProcessing) return

    try {
      setIsProcessing(true)

      const response = await fetch('/api/checkin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrData, eventId }),
      })

      const data = await response.json()

      if (!response.ok) {
        setLastCheckIn({
          success: false,
          message: data.error || 'Check-in failed',
        })
        toast.error(data.error || 'Invalid QR code')
        return
      }

      setLastCheckIn({
        success: true,
        message: data.message,
        attendee: data.attendee,
      })

      setCheckedInCount((prev) => prev + 1)
      setManualQRCode('')

      toast.success(`${data.attendee.name} checked in successfully!`)

      // Allow scanning again after 2 seconds
      setTimeout(() => {
        startCamera()
      }, 2000)
    } catch (error) {
      console.error('[v0] Check-in error:', error)
      setLastCheckIn({
        success: false,
        message: 'An error occurred during check-in',
      })
      toast.error('An error occurred. Please try again.')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleLogout = async () => {
    stopCamera()
    try {
      await fetch('/api/admin/logout', { method: 'POST' })
    } catch (error) {
      console.error('[v0] Logout error:', error)
    }
    router.push('/admin/login')
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading check-in...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">Check-in</h1>
            <p className="text-muted-foreground">Scan attendee QR codes</p>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>

        {/* Stats Card */}
        <Card className="mb-8 bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-muted-foreground mb-2">Total Checked In</p>
              <p className="text-5xl font-bold text-green-600 dark:text-green-400">
                {checkedInCount}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Camera Scanner */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="h-5 w-5" />
              Scan QR Code
            </CardTitle>
            <CardDescription>
              Position the QR code in front of your camera
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {!isCameraActive && (
                <Button
                  onClick={startCamera}
                  size="lg"
                  className="w-full"
                  disabled={isProcessing}
                >
                  <Camera className="h-4 w-4 mr-2" />
                  Start Camera
                </Button>
              )}

              <div className={isCameraActive ? 'space-y-4' : 'hidden'}>
                <div className="relative bg-black rounded-lg overflow-hidden aspect-square">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <canvas ref={canvasRef} className="hidden" />
                  <div className="absolute inset-0 border-2 border-green-500 m-auto w-48 h-48 rounded-lg pointer-events-none">
                    <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-green-500"></div>
                    <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-green-500"></div>
                    <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-green-500"></div>
                    <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-green-500"></div>
                  </div>
                </div>
                <Button
                  onClick={stopCamera}
                  variant="destructive"
                  className="w-full"
                >
                  Stop Camera
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Manual Entry */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Manual Entry</CardTitle>
            <CardDescription>
              Enter QR code data manually if scanning fails
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div>
                <Label htmlFor="qrcode">QR Code Data</Label>
                <Input
                  id="qrcode"
                  placeholder="Paste QR code data here"
                  value={manualQRCode}
                  onChange={(e) => setManualQRCode(e.target.value)}
                  disabled={isProcessing || isCameraActive}
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={isProcessing || !manualQRCode.trim() || isCameraActive}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  'Submit'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Last Check-in Result */}
        {lastCheckIn && (
          <Card
            className={
              lastCheckIn.success
                ? 'border-green-200 bg-green-50 dark:bg-green-950 dark:border-green-800'
                : 'border-red-200 bg-red-50 dark:bg-red-950 dark:border-red-800'
            }
          >
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                {lastCheckIn.success ? (
                  <CheckCircle2 className="h-6 w-6 text-green-600 mt-1 flex-shrink-0" />
                ) : (
                  <XCircle className="h-6 w-6 text-red-600 mt-1 flex-shrink-0" />
                )}
                <div className="flex-1">
                  <h3
                    className={
                      lastCheckIn.success
                        ? 'font-semibold text-green-900 dark:text-green-100'
                        : 'font-semibold text-red-900 dark:text-red-100'
                    }
                  >
                    {lastCheckIn.message}
                  </h3>
                  {lastCheckIn.attendee && (
                    <div className="mt-2 text-sm">
                      <p className="font-medium">{lastCheckIn.attendee.name}</p>
                      <p className="text-gray-600 dark:text-gray-400">
                        {lastCheckIn.attendee.email}
                      </p>
                      <p className="text-gray-600 dark:text-gray-400">
                        Ticket: {lastCheckIn.attendee.ticketCode}
                      </p>
                      {lastCheckIn.attendee.checkedInAt && (
                        <p className="text-gray-600 dark:text-gray-400 mt-1">
                          Checked in at{' '}
                          {new Date(lastCheckIn.attendee.checkedInAt).toLocaleTimeString()}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
