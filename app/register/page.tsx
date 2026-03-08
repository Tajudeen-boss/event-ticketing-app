'use client'

import { useState } from 'react'
import { EventSelector } from '@/components/EventSelector'
import { RegistrationForm } from '@/components/RegistrationForm'
import { ReceiptUpload } from '@/components/ReceiptUpload'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircle2, ArrowRight } from 'lucide-react'

type RegistrationStep = 'event-selection' | 'registration' | 'payment'

export default function RegisterPage() {
  const [step, setStep] = useState<RegistrationStep>('event-selection')
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null)
  const [registrationData, setRegistrationData] = useState<any | null>(null)

  const handleEventSelected = (eventId: string, eventName: string) => {
    // Fetch full event details
    fetch(`/api/events/${eventId}`)
      .then(res => res.json())
      .then(data => {
        setSelectedEvent(data)
        setStep('registration')
      })
      .catch(err => {
        console.error('Failed to fetch event details:', err)
        setSelectedEvent({ id: eventId, name: eventName })
        setStep('registration')
      })
  }

  const handleRegistrationSuccess = (data: any) => {
    setRegistrationData(data)
    setStep('payment')
  }

  const handlePaymentSuccess = () => {
    // Reset form
    setStep('event-selection')
    setSelectedEvent(null)
    setRegistrationData(null)
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <div className="container max-w-2xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Event Registration</h1>
          <p className="text-lg text-muted-foreground">Register for upcoming events and purchase tickets</p>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8 flex items-center gap-4">
          <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${step === 'event-selection' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
            <span className="font-medium">1. Select Event</span>
          </div>
          <ArrowRight className="h-5 w-5 text-muted-foreground" />
          <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${step === 'registration' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
            <span className="font-medium">2. Register</span>
          </div>
          <ArrowRight className="h-5 w-5 text-muted-foreground" />
          <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${step === 'payment' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
            <span className="font-medium">3. Payment</span>
          </div>
        </div>

        {/* Step Content */}
        <div className="space-y-6">
          {step === 'event-selection' && (
            <div>
              <h2 className="text-2xl font-semibold mb-4">Choose an Event</h2>
              <EventSelector onEventSelected={handleEventSelected} />
            </div>
          )}

          {step === 'registration' && selectedEvent && (
            <div>
              <h2 className="text-2xl font-semibold mb-4">Your Details</h2>
              <RegistrationForm
                eventId={selectedEvent.id}
                eventName={selectedEvent.name}
                onSuccess={handleRegistrationSuccess}
              />
            </div>
          )}

          {step === 'payment' && registrationData && selectedEvent && (
            <div>
              <h2 className="text-2xl font-semibold mb-4">Payment Verification</h2>
              <div className="space-y-6">
                {selectedEvent.bankName && (
                  <Card className="bg-muted/50 border-none shadow-none">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-semibold uppercase tracking-wider">Bank Payment Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Bank Name:</span>
                        <span className="font-medium">{selectedEvent.bankName}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Account Number:</span>
                        <span className="font-medium">{selectedEvent.accountNumber}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Account Name:</span>
                        <span className="font-medium">{selectedEvent.accountName}</span>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <ReceiptUpload
                  registrationData={registrationData}
                  eventId={selectedEvent.id}
                  onSuccess={handlePaymentSuccess}
                />
                
                <Card className="border-green-200 bg-green-50 dark:bg-green-950 dark:border-green-800">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="h-6 w-6 text-green-600" />
                      <div>
                        <CardTitle className="text-green-900 dark:text-green-100">Next Steps</CardTitle>
                        <CardDescription className="text-green-700 dark:text-green-200">
                          After uploading your receipt
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ol className="list-decimal list-inside space-y-2 text-sm text-green-800 dark:text-green-200">
                      <li>Our admin team will verify your payment receipt</li>
                      <li>Once verified, your ticket will be generated</li>
                      <li>You'll receive an email with your ticket and QR code</li>
                      <li>On the event day, present the QR code at check-in</li>
                    </ol>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
