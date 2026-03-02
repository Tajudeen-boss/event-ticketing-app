'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'

export function Navbar() {
  const pathname = usePathname()

  const isAdmin = pathname?.startsWith('/admin')

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <nav className="flex h-14 sm:h-16 items-center justify-between px-4 sm:px-6 max-w-7xl mx-auto w-full">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold text-base sm:text-lg flex-shrink-0">
          <div className="w-7 h-7 sm:w-8 sm:h-8 bg-primary rounded-lg flex items-center justify-center flex-shrink-0">
            <span className="text-primary-foreground text-xs sm:text-sm font-bold">ET</span>
          </div>
          <span className="text-foreground hidden xs:inline">ScanTix</span>
        </Link>

        {/* Navigation Links - Hidden on small screens */}
        <div className="hidden sm:flex items-center gap-4 sm:gap-6">
          {!isAdmin && (
            <>
              <Link
                href="/"
                className={`text-xs sm:text-sm font-medium transition-colors ${
                  pathname === '/'
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Browse
              </Link>
              <Link
                href="/create-event"
                className={`text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  pathname === '/create-event'
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Create
              </Link>
            </>
          )}

          {isAdmin && (
            <Link
              href="/"
              className="text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap"
            >
              Exit Admin
            </Link>
          )}
        </div>

        {/* Admin Button */}
        <div className="flex-shrink-0">
          <Button
            asChild
            variant={isAdmin ? 'secondary' : 'default'}
            size="sm"
            className="text-xs sm:text-sm px-3 sm:px-4"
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
