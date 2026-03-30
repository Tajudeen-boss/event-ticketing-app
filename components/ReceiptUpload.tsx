'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { Upload, CheckCircle2, Loader2, X, FileUp } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'

interface ReceiptUploadProps {
  registrationData: any
  eventId: string
  ticketType?: string
  onSuccess: () => void
}

export function ReceiptUpload({ registrationData, eventId, ticketType, onSuccess }: ReceiptUploadProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (file: File) => {
    if (!file) return

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf']
    if (!allowedTypes.includes(file.type)) {
      toast.error('Invalid file type. Only PDF, JPG, and PNG are allowed')
      return
    }

    // Validate file size
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB')
      return
    }

    setIsLoading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('registrationData', JSON.stringify(registrationData))
      formData.append('eventId', eventId)
      if (ticketType) {
        formData.append('ticketType', ticketType)
      }

      const response = await fetch('/api/upload-receipt', {
        method: 'POST',
        body: formData,
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Upload and registration failed')
        return
      }

      setUploadedFile(file.name)
      toast.success('Registration and receipt upload successful!')
      onSuccess()
    } catch (error) {
      console.error('Upload error:', error)
      toast.error('Failed to upload receipt')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      handleFileSelect(file)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upload Payment Receipt</CardTitle>
        <CardDescription>
          Upload proof of payment for verification
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Alert>
          <AlertDescription>
            Please upload a clear image or PDF of your payment receipt. We accept JPG, PNG, and PDF files (max 5MB).
          </AlertDescription>
        </Alert>

        {uploadedFile ? (
          <div className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            <div className="flex-1">
              <p className="font-medium text-green-900 dark:text-green-100">Upload successful</p>
              <p className="text-sm text-green-700 dark:text-green-200">{uploadedFile}</p>
            </div>
            <button
              onClick={() => setUploadedFile(null)}
              className="text-green-600 hover:text-green-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        ) : (
          <div
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              isDragging
                ? 'border-primary bg-primary/5'
                : 'border-muted-foreground/25 hover:border-primary/50'
            }`}
          >
            <div className="flex flex-col items-center gap-3">
              <div className="p-3 bg-primary/10 rounded-full">
                <FileUp className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="font-medium">Drag and drop your receipt here</p>
                <p className="text-sm text-muted-foreground">or click to browse</p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleFileSelect(file)
                }}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Choose File
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        <div className="space-y-2 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Accepted formats:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>PDF documents</li>
            <li>JPEG images</li>
            <li>PNG images</li>
            <li>Maximum file size: 5MB</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}
