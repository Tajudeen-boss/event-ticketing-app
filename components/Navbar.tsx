'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'

export function Navbar() {
  const pathname = usePathname()

  const isAdmin = pathname?.startsWith('/admin')

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur">
      <nav className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3 font-semibold text-base sm:text-lg flex-shrink-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm flex-shrink-0">
            <span className="text-sm font-bold">ST</span>
          </div>
          <div className="leading-tight">
            <span className="block text-foreground">ScanTix</span>
            <span className="hidden text-xs font-normal text-muted-foreground sm:block">Event ticketing and registration</span>
          </div>
        </Link>

        <div className="hidden items-center gap-6 md:flex">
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
                Home
              </Link>
              <Link
                href="/create-event"
                className={`text-sm font-medium transition-colors whitespace-nowrap ${
                  pathname === '/create-event'
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Create Event
              </Link>
              <a href="/#events" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                Events
              </a>
            </>
          )}

          {isAdmin && (
            <Link
              href="/"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap"
            >
              Exit Admin
            </Link>
          )}
        </div>

        <div className="flex-shrink-0">
          <Button
            asChild
            variant={isAdmin ? 'secondary' : 'default'}
            size="sm"
            className="px-3 sm:px-4"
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
