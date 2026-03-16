'use client'

import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui'
import { useGenerationProgress } from '@/lib/hooks/use-generation-progress'
import type { JobStatus } from '@/lib/types/generation'

import { PauseResumeControls } from './pause-resume-controls'

interface ProgressBarProps {
  datasetId: string
}

function formatEta(seconds: number): string {
  if (seconds <= 0) {
    return '~0m remaining'
  }

  const hours = Math.floor(seconds / 3600)
  const minutes = Math.ceil((seconds % 3600) / 60)

  if (hours > 0) {
    return `~${hours}h ${minutes}m remaining`
  }

  return `~${minutes}m remaining`
}

function statusVariant(
  status: JobStatus,
): 'default' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline' {
  if (status === 'running') {
    return 'default'
  }
  if (status === 'paused') {
    return 'warning'
  }
  if (status === 'complete') {
    return 'success'
  }
  if (status === 'failed') {
    return 'destructive'
  }
  return 'outline'
}

export function ProgressBar({ datasetId }: ProgressBarProps) {
  const { progress, isConnected, error } = useGenerationProgress(datasetId)

  if (!progress) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Generation Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Waiting for progress...</p>
        </CardContent>
      </Card>
    )
  }

  const percentage =
    progress.total > 0
      ? Math.min(100, Math.round((progress.completed / progress.total) * 100))
      : 0
  const ratePerMinute = progress.rate * 60

  return (
    <Card>
      <CardHeader className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <CardTitle>Generation Progress</CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant={statusVariant(progress.status)}>{progress.status}</Badge>
            <Badge variant={progress.errors > 0 ? 'destructive' : 'outline'}>
              {progress.errors} errors
            </Badge>
          </div>
        </div>

        <div className="h-3 w-full rounded-full bg-muted">
          <div
            className="h-3 rounded-full bg-primary transition-all"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <p className="text-sm font-medium">
          {progress.completed.toLocaleString()} / {progress.total.toLocaleString()} examples
        </p>

        <div className="grid grid-cols-1 gap-2 text-sm text-muted-foreground sm:grid-cols-3">
          <p>{ratePerMinute.toFixed(1)} examples/min</p>
          <p>{formatEta(progress.eta)}</p>
          <p>{isConnected ? 'Live updates connected' : 'Reconnecting...'}</p>
        </div>

        <PauseResumeControls
          datasetId={datasetId}
          jobStatus={progress.status}
          onStatusChange={() => undefined}
        />

        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </CardContent>
    </Card>
  )
}
