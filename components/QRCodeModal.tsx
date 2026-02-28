'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Eye, Download } from 'lucide-react'

interface QRCodeModalProps {
  qrCodeUrl: string
  attendeeName: string
  attendeeEmail: string
}

export function QRCodeModal({
  qrCodeUrl,
  attendeeName,
  attendeeEmail,
}: QRCodeModalProps) {
  const [isOpen, setIsOpen] = useState(false)

  const handleDownload = async () => {
    try {
      const response = await fetch(qrCodeUrl)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${attendeeName.replace(/\s+/g, '-')}-qrcode.png`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Download error:', error)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" title="View QR code">
          <Eye className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>QR Code</DialogTitle>
          <DialogDescription>
            Entry QR code for {attendeeName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Preview Section */}
          <div className="bg-muted rounded-lg p-8 flex items-center justify-center">
            <img
              src={qrCodeUrl}
              alt="QR Code"
              className="w-64 h-64 object-contain"
            />
          </div>

          {/* Attendee Info */}
          <div className="bg-card border rounded-lg p-3 space-y-2">
            <p className="text-sm font-medium text-foreground">{attendeeName}</p>
            <p className="text-xs text-muted-foreground">{attendeeEmail}</p>
          </div>

          {/* Actions */}
          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => setIsOpen(false)}
            >
              Close
            </Button>
            <Button onClick={handleDownload}>
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
