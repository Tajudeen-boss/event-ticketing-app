'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'
import { Ticket, Shield, Barcode, Mail } from 'lucide-react'

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <div className="container max-w-6xl mx-auto py-12 px-4">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-foreground mb-4">Event Ticketing System</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            A complete solution for event registration, payment verification, ticket generation, and attendee check-in
          </p>
        </div>

        {/* Main Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
          <Link href="/register">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow h-full">
              <CardHeader>
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
                    <Ticket className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                  </div>
                  <CardTitle>Register for Event</CardTitle>
                </div>
                <CardDescription>
                  Browse events and register with your details
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  1. Select an event<br />
                  2. Enter your information<br />
                  3. Upload payment receipt<br />
                  4. Receive ticket via email
                </p>
                <Button className="w-full">Start Registration</Button>
              </CardContent>
            </Card>
          </Link>

          <Link href="/admin">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow h-full">
              <CardHeader>
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-lg">
                    <Shield className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                  </div>
                  <CardTitle>Admin Dashboard</CardTitle>
                </div>
                <CardDescription>
                  Verify payments and generate tickets
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  1. Review pending registrations<br />
                  2. Verify payment receipts<br />
                  3. Generate and send tickets<br />
                  4. Track attendees
                </p>
                <Button className="w-full">Open Dashboard</Button>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Features Grid */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-foreground mb-8 text-center">Key Features</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <div className="p-2 bg-green-100 dark:bg-green-900 rounded w-fit mb-2">
                  <Ticket className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
                <CardTitle className="text-lg">Event Registration</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Easy event selection and attendee registration with real-time seat availability
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded w-fit mb-2">
                  <Mail className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <CardTitle className="text-lg">Payment Verification</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Upload payment receipts for manual verification with admin notes
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="p-2 bg-yellow-100 dark:bg-yellow-900 rounded w-fit mb-2">
                  <Barcode className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                </div>
                <CardTitle className="text-lg">QR Code Tickets</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Unique QR codes for each ticket, sent via email after verification
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="p-2 bg-red-100 dark:bg-red-900 rounded w-fit mb-2">
                  <Shield className="h-5 w-5 text-red-600 dark:text-red-400" />
                </div>
                <CardTitle className="text-lg">Admin Controls</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Full control over verification, ticket generation, and audit logs
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="p-2 bg-indigo-100 dark:bg-indigo-900 rounded w-fit mb-2">
                  <Barcode className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <CardTitle className="text-lg">Check-in Scanner</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Real-time QR code scanning for quick event day check-ins
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="p-2 bg-pink-100 dark:bg-pink-900 rounded w-fit mb-2">
                  <Mail className="h-5 w-5 text-pink-600 dark:text-pink-400" />
                </div>
                <CardTitle className="text-lg">Email Notifications</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Automated emails with ticket details and QR codes via Resend
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Check-in Section */}
        <div className="text-center">
          <h2 className="text-3xl font-bold text-foreground mb-4">Event Day Check-in</h2>
          <p className="text-muted-foreground mb-8">
            Use our QR code scanner to quickly check in attendees on event day
          </p>
          <Link href="/checkin">
            <Button size="lg">
              <Barcode className="mr-2 h-5 w-5" />
              Open Check-in Scanner
            </Button>
          </Link>
        </div>
      </div>
    </main>
  )
}
