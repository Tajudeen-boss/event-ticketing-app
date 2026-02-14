'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'

export function Navbar() {
  const pathname = usePathname()

  const isAdmin = pathname?.startsWith('/admin')

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <nav className="flex h-16 items-center justify-between px-6 max-w-7xl mx-auto w-full">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold text-lg">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <span className="text-primary-foreground text-sm font-bold">ET</span>
          </div>
          <span className="text-foreground">EventTix</span>
        </Link>

        {/* Navigation Links */}
        <div className="flex items-center gap-6">
          {!isAdmin && (
            <>
              <Link
                href="/"
                className={`text-sm font-medium transition-colors ${
                  pathname === '/'
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Browse Events
              </Link>
              <Link
                href="/create-event"
                className={`text-sm font-medium transition-colors ${
                  pathname === '/create-event'
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Create Event
              </Link>
            </>
          )}

          {isAdmin && (
            <Link
              href="/"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Exit Admin
            </Link>
          )}
        </div>

        {/* Admin Button */}
        <div>
          <Button
            asChild
            variant={isAdmin ? 'secondary' : 'default'}
            size="sm"
          >
            <Link href="/admin">
              {isAdmin ? 'Dashboard' : 'Admin'}
            </Link>
          </Button>
        </div>
      </nav>
    </header>
  )
}
