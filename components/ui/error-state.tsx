import { AlertCircle, AlertTriangle, Info } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Button } from './button'

type ErrorVariant = 'error' | 'warning' | 'info'

interface ErrorAction {
  label: string
  href?: string
  onClick?: () => void
}

interface ErrorStateProps {
  title: string
  message: string
  variant?: ErrorVariant
  action?: ErrorAction
  inline?: boolean
  className?: string
}

const variantConfig: Record<
  ErrorVariant,
  {
    icon: typeof AlertCircle
    containerClass: string
    iconClass: string
    titleClass: string
  }
> = {
  error: {
    icon: AlertCircle,
    containerClass: 'border-destructive/50 bg-destructive/5',
    iconClass: 'text-destructive',
    titleClass: 'text-destructive',
  },
  warning: {
    icon: AlertTriangle,
    containerClass: 'border-warning/50 bg-warning/5',
    iconClass: 'text-warning',
    titleClass: 'text-warning-foreground',
  },
  info: {
    icon: Info,
    containerClass: 'border-primary/50 bg-primary/5',
    iconClass: 'text-primary',
    titleClass: 'text-primary',
  },
}

export function ErrorState({
  title,
  message,
  variant = 'error',
  action,
  inline = false,
  className,
}: ErrorStateProps) {
  const config = variantConfig[variant]
  const Icon = config.icon

  if (inline) {
    return (
      <div
        className={cn(
          'flex items-start gap-3 rounded-lg border p-4',
          config.containerClass,
          className,
        )}
      >
        <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', config.iconClass)} />
        <div className="min-w-0 flex-1">
          <p className={cn('text-sm font-medium', config.titleClass)}>
            {title}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{message}</p>
          {action && (
            <div className="mt-2">
              {action.href ? (
                <a href={action.href}>
                  <Button variant="outline" size="sm">
                    {action.label}
                  </Button>
                </a>
              ) : (
                <Button variant="outline" size="sm" onClick={action.onClick}>
                  {action.label}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border p-12 text-center',
        config.containerClass,
        className,
      )}
    >
      <Icon className={cn('h-10 w-10', config.iconClass)} />
      <h3 className={cn('mt-4 text-lg font-semibold', config.titleClass)}>
        {title}
      </h3>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">{message}</p>
      {action && (
        <div className="mt-4">
          {action.href ? (
            <a href={action.href}>
              <Button variant="outline">{action.label}</Button>
            </a>
          ) : (
            <Button variant="outline" onClick={action.onClick}>
              {action.label}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
