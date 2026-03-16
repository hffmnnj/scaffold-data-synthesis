import { type HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type BadgeVariant = 'default' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline'

const variantClasses: Record<BadgeVariant, string> = {
  default:
    'bg-primary text-primary-foreground border-transparent',
  secondary:
    'bg-secondary text-secondary-foreground border-transparent',
  success:
    'bg-success text-success-foreground border-transparent',
  warning:
    'bg-warning text-warning-foreground border-transparent',
  destructive:
    'bg-destructive text-destructive-foreground border-transparent',
  outline:
    'text-foreground border-border',
}

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
        'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
        variantClasses[variant],
        className
      )}
      {...props}
    />
  )
}
