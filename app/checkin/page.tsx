import { QRScanner } from '@/components/QRScanner'

export const metadata = {
  title: 'Event Check-in',
  description: 'Scan attendee QR codes for event check-in',
}

export default function CheckinPage() {
  return <QRScanner />
}
