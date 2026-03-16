import { cn } from '@/lib/utils'
import { type ReactNode } from 'react'

interface ContentProps {
  children: ReactNode
  className?: string
}

export function Content({ children, className }: ContentProps) {
  return (
    <div className={cn('mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8', className)}>
      {children}
    </div>
  )
}
