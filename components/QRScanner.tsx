'use client'

import { useRef, useEffect, useState } from 'react'
import jsQR from 'jsqr'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { Camera, X, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react'
import { format } from 'date-fns'

interface CheckInResult {
  success: boolean
  message: string
  attendee: {
    id: string
    name: string
    email: string
    event: string
    checkedInAt: string
    status: 'checked_in' | 'already_checked_in'
  }
}

export function QRScanner() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isScanning, setIsScanning] = useState(false)
  const [lastScannedCode, setLastScannedCode] = useState<string | null>(null)
  const [scannedResults, setScannedResults] = useState<CheckInResult[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [eventStats, setEventStats] = useState<{
    eventName: string
    totalAttendees: number
    checkedIn: number
    remaining: number
    checkInPercentage: number
  } | null>(null)
  const [selectedEventId, setSelectedEventId] = useState<string>('')

  // Start camera
  const startScanning = async () => {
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
        setIsScanning(true)

        video.onloadedmetadata = async () => {
          try {
            await video.play()
          } catch (error) {
            console.error('Video play error:', error)
          }
        }
      }
    } catch (error) {
      console.error('Camera error:', error)
      toast.error('Failed to access camera')
    }
  }

  // Stop camera
  const stopScanning = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks()
      tracks.forEach((track) => track.stop())
    }
    setIsScanning(false)
  }

  // QR code scanning loop
  useEffect(() => {
    if (!isScanning || !videoRef.current || !canvasRef.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const video = videoRef.current

    const scanInterval = setInterval(() => {
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        ctx?.drawImage(video, 0, 0)

        const imageData = ctx?.getImageData(0, 0, canvas.width, canvas.height)
        if (imageData) {
          const code = jsQR(imageData.data, imageData.width, imageData.height)
          if (code) {
            const scannedValue = code.data
            if (scannedValue !== lastScannedCode) {
              setLastScannedCode(scannedValue)
              handleQRScan(scannedValue)
            }
          }
        }
      }
    }, 100)

    return () => clearInterval(scanInterval)
  }, [isScanning, lastScannedCode])

  const handleQRScan = async (qrData: string) => {
    setIsProcessing(true)
    try {
      const response = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrData }),
      })

      const result = await response.json()

      if (response.ok) {
        if (result.success) {
          toast.success(`Checked in: ${result.attendee.name}`)
        } else {
          toast.warning(result.message)
        }
      } else {
        toast.error(result.error || 'Check-in failed')
      }

      setScannedResults((prev) => [result, ...prev.slice(0, 9)])
    } catch (error) {
      console.error('Check-in error:', error)
      toast.error('Failed to process check-in')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <div className="container max-w-4xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Event Check-in</h1>
          <p className="text-lg text-muted-foreground">Scan attendee QR codes for check-in</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Scanner Section */}
          <div className="lg:col-span-2 space-y-6">
            {/* Camera Feed */}
            <Card className={isScanning ? '' : 'hidden'}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Camera className="h-5 w-5" />
                    Camera Feed
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="relative bg-black rounded-lg overflow-hidden" style={{ aspectRatio: '16/9' }}>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    <canvas ref={canvasRef} className="hidden" />
                    {isProcessing && (
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                        <Loader2 className="h-8 w-8 text-white animate-spin" />
                      </div>
                    )}
                  </div>
                  <Button onClick={stopScanning} variant="destructive" className="w-full mt-4">
                    <X className="mr-2 h-4 w-4" />
                    Stop Scanning
                  </Button>
                </CardContent>
              </Card>

            {!isScanning && (
              <Card>
                <CardHeader>
                  <CardTitle>Start Scanning</CardTitle>
                  <CardDescription>Click to open camera and scan QR codes</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button onClick={startScanning} size="lg" className="w-full">
                    <Camera className="mr-2 h-5 w-5" />
                    Open Camera
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Recent Scans */}
            {scannedResults.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Recent Check-ins</CardTitle>
                  <CardDescription>{scannedResults.length} scanned today</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {scannedResults.map((result, idx) => (
                      <div
                        key={idx}
                        className={`p-4 rounded-lg border ${
                          result.success
                            ? 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800'
                            : 'bg-yellow-50 dark:bg-yellow-950 border-yellow-200 dark:border-yellow-800'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          {result.success ? (
                            <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                          ) : (
                            <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm">{result.attendee.name}</p>
                            <p className="text-xs text-muted-foreground">{result.attendee.email}</p>
                            <p className="text-xs text-muted-foreground mt-1">{result.attendee.event}</p>
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(result.attendee.checkedInAt), 'h:mm a')}
                            </p>
                          </div>
                          <Badge
                            className={
                              result.success
                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100'
                                : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100'
                            }
                          >
                            {result.attendee.status === 'checked_in' ? 'Checked In' : 'Already In'}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Stats Section */}
          <div>
            {eventStats && (
              <Card className="sticky top-4">
                <CardHeader>
                  <CardTitle className="text-lg">{eventStats.eventName}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium">Check-in Progress</span>
                      <span className="text-lg font-bold text-primary">{eventStats.checkInPercentage}%</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-3">
                      <div
                        className="bg-primary h-3 rounded-full transition-all"
                        style={{ width: `${eventStats.checkInPercentage}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-muted rounded-lg p-3">
                      <p className="text-xs text-muted-foreground">Checked In</p>
                      <p className="text-2xl font-bold">{eventStats.checkedIn}</p>
                    </div>
                    <div className="bg-muted rounded-lg p-3">
                      <p className="text-xs text-muted-foreground">Remaining</p>
                      <p className="text-2xl font-bold">{eventStats.remaining}</p>
                    </div>
                  </div>

                  <div className="pt-4 border-t">
                    <p className="text-xs text-muted-foreground">Total Attendees</p>
                    <p className="text-3xl font-bold">{eventStats.totalAttendees}</p>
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
