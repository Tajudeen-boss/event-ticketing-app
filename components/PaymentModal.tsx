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
import { Eye, Download, X } from 'lucide-react'

interface PaymentModalProps {
  receiptUrl: string
  fileName: string
  attendeeName: string
}

export function PaymentModal({
  receiptUrl,
  fileName,
  attendeeName,
}: PaymentModalProps) {
  const [isOpen, setIsOpen] = useState(false)

  const isImage = /\.(jpg|jpeg|png|gif)$/i.test(fileName)
  const isPdf = /\.pdf$/i.test(fileName)

  const handleDownload = async () => {
    try {
      const response = await fetch(receiptUrl)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = fileName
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
        <Button variant="outline" size="sm" title="View payment evidence">
          <Eye className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Payment Evidence</DialogTitle>
          <DialogDescription>
            Payment receipt for {attendeeName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Preview Section */}
          <div className="bg-muted rounded-lg p-4 min-h-96 flex items-center justify-center overflow-auto">
            {isImage ? (
              <img
                src={receiptUrl}
                alt="Payment receipt"
                className="max-w-full max-h-96 object-contain rounded"
              />
            ) : isPdf ? (
              <div className="text-center space-y-4">
                <div className="text-6xl">📄</div>
                <p className="text-muted-foreground">{fileName}</p>
                <p className="text-sm text-muted-foreground">
                  Click download to view the PDF
                </p>
              </div>
            ) : (
              <div className="text-center space-y-4">
                <div className="text-6xl">📁</div>
                <p className="text-muted-foreground">{fileName}</p>
              </div>
            )}
          </div>

          {/* File Info */}
          <div className="bg-card border rounded-lg p-3">
            <p className="text-sm font-medium">File: {fileName}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Uploaded for verification
            </p>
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
