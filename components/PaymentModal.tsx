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
import { Eye, Download, X, FileText } from 'lucide-react'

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

  // Detect file type from receiptUrl if fileName doesn't have extension
  const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(receiptUrl) || /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName)
  const isPdf = /\.pdf$/i.test(receiptUrl) || /\.pdf$/i.test(fileName)

  const handleDownload = async () => {
    try {
      const response = await fetch(receiptUrl)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = fileName.includes('.') ? fileName : `${fileName}${isPdf ? '.pdf' : isImage ? '.png' : ''}`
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
        <Button
          variant="outline"
          size="sm"
          className="h-8 sm:h-9 w-8 sm:w-9 p-0 overflow-hidden relative group"
          title="View payment evidence"
        >
          {isImage ? (
            <img
              src={receiptUrl}
              alt="Receipt"
              className="h-full w-full object-cover transition-transform group-hover:scale-110"
            />
          ) : isPdf ? (
            <div className="flex flex-col items-center justify-center h-full w-full bg-red-50 text-red-600 dark:bg-red-950/20">
              <FileText className="h-5 w-5" />
              <span className="text-[8px] font-bold mt-0.5">PDF</span>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full w-full bg-muted">
              <Eye className="h-4 w-4" />
            </div>
          )}
          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Eye className="h-3 w-3 text-white" />
          </div>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl h-[85vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-2">
          <DialogTitle>Payment Evidence</DialogTitle>
          <DialogDescription>
            Payment receipt for {attendeeName}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden p-6 pt-2 flex flex-col gap-4">
          {/* Preview Section */}
          <div className="flex-1 bg-muted rounded-lg border relative min-h-0">
            {isImage ? (
              <div className="h-full w-full flex items-center justify-center p-2">
                <img
                  src={receiptUrl}
                  alt="Payment receipt"
                  className="max-w-full max-h-full object-contain shadow-sm rounded-sm"
                />
              </div>
            ) : isPdf ? (
              <iframe
                src={`${receiptUrl}#toolbar=0`}
                className="h-full w-full rounded-lg"
                title="Receipt PDF Preview"
              />
            ) : (
              <div className="h-full w-full flex flex-col items-center justify-center space-y-4">
                <FileText className="h-16 w-16 text-muted-foreground" />
                <p className="text-muted-foreground text-center px-4">{fileName}</p>
                <p className="text-sm text-muted-foreground">
                  Preview not available for this file type.
                </p>
              </div>
            )}
          </div>

          {/* Actions & Info */}
          <div className="flex items-center justify-between bg-card border rounded-lg p-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">File: {fileName}</p>
              <p className="text-xs text-muted-foreground">Uploaded for verification</p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsOpen(false)}
              >
                Close
              </Button>
              <Button size="sm" onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
