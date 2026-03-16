'use client'

import { cn } from '@/lib/utils'

interface HeaderProps {
  className?: string
}

export function Header({ className }: HeaderProps) {
  return (
    <header
      className={cn(
        'flex h-14 items-center justify-between border-b bg-background px-6',
        className
      )}
    >
      <div className="flex items-center gap-3">
        {/* Spacer for mobile hamburger */}
        <div className="w-8 lg:hidden" />
        <h1 className="text-sm font-semibold text-foreground">Scaffold</h1>
      </div>

      <div className="flex items-center gap-4">
        {/* Provider status indicator */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span
            className={cn(
              'inline-block h-2 w-2 rounded-full',
              'bg-muted-foreground/40'
            )}
            aria-label="No providers connected"
          />
          <span className="hidden sm:inline">No providers connected</span>
        </div>
      </div>
    </header>
  )
}
