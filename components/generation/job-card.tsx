'use client'

import Link from 'next/link'
import { useState } from 'react'

import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui'
import { useToast } from '@/components/ui/toast'
import type { JobStatus } from '@/lib/types/generation'

export interface JobListItem {
  id: string
  datasetId: string
  status: JobStatus
  progress: number
  totalTarget: number
  startedAt: string | null
  completedAt: string | null
  errorMessage: string | null
  createdAt: string
  dataset: {
    id: string
    name: string
  }
}

interface JobCardProps {
  job: JobListItem
  onRefresh: () => void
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

function formatRelativeTime(value: string | null): string {
  if (!value) {
    return 'Not started'
  }

  const diffMs = Date.now() - new Date(value).getTime()
  const diffMinutes = Math.max(1, Math.floor(diffMs / 60000))

  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`
  }

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) {
    return `${diffHours}h ago`
  }

  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays}d ago`
}

function formatDuration(startedAt: string | null, completedAt: string | null): string {
  if (!startedAt) {
    return 'Not started'
  }

  const started = new Date(startedAt).getTime()
  const ended = completedAt ? new Date(completedAt).getTime() : Date.now()
  const elapsed = Math.max(0, ended - started)
  const totalMinutes = Math.floor(elapsed / 60000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  if (hours > 0) {
    return `Took ${hours}h ${minutes}m`
  }

  return `Took ${minutes}m`
}

export function JobCard({ job, onRefresh }: JobCardProps) {
  const { toast } = useToast()
  const [loadingAction, setLoadingAction] = useState<'resume' | 'delete' | null>(
    null,
  )

  const percentage =
    job.totalTarget > 0
      ? Math.min(100, Math.round((job.progress / job.totalTarget) * 100))
      : 0

  const handleResume = async () => {
    setLoadingAction('resume')
    try {
      const response = await fetch(`/api/generate/${job.datasetId}/resume`, {
        method: 'POST',
      })

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string }
        throw new Error(payload.error ?? 'Failed to resume job')
      }

      toast('Job resumed', 'success')
      onRefresh()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to resume job'
      toast(message, 'error')
    } finally {
      setLoadingAction(null)
    }
  }

  const handleDelete = async () => {
    const confirmed = window.confirm('Delete this job record?')
    if (!confirmed) {
      return
    }

    setLoadingAction('delete')
    try {
      const response = await fetch(`/api/generate?jobId=${job.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string }
        throw new Error(payload.error ?? 'Failed to delete job')
      }

      toast('Job deleted', 'success')
      onRefresh()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete job'
      toast(message, 'error')
    } finally {
      setLoadingAction(null)
    }
  }

  return (
    <Card>
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">
            <Link
              href={`/dashboard/datasets`}
              className="hover:underline"
            >
              {job.dataset.name}
            </Link>
          </CardTitle>
          <Badge variant={statusVariant(job.status)}>{job.status}</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="text-sm text-muted-foreground">
          <p>
            {job.progress.toLocaleString()} / {job.totalTarget.toLocaleString()}
          </p>
          {(job.status === 'running' || job.status === 'paused') && (
            <div className="mt-2 h-2 w-full rounded-full bg-muted">
              <div
                className="h-2 rounded-full bg-primary transition-all"
                style={{ width: `${percentage}%` }}
              />
            </div>
          )}
        </div>

        <div className="space-y-1 text-xs text-muted-foreground">
          <p>Started {formatRelativeTime(job.startedAt ?? job.createdAt)}</p>
          {(job.status === 'complete' || job.status === 'failed') && (
            <p>{formatDuration(job.startedAt, job.completedAt)}</p>
          )}
        </div>

        {job.errorMessage ? (
          <p className="rounded-md border border-destructive/40 bg-destructive/5 p-2 text-xs text-destructive">
            {job.errorMessage}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {job.status === 'paused' ? (
            <Button
              type="button"
              size="sm"
              loading={loadingAction === 'resume'}
              onClick={() => void handleResume()}
            >
              Resume
            </Button>
          ) : null}

          {(job.status === 'running' || job.status === 'complete') && (
            <Link
              href={`/dashboard/datasets/${job.datasetId}/preview`}
              className="inline-flex h-8 items-center justify-center rounded-sm border border-input bg-background px-3 text-xs font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              View Examples
            </Link>
          )}

          <Button
            type="button"
            size="sm"
            variant="destructive"
            loading={loadingAction === 'delete'}
            onClick={() => void handleDelete()}
          >
            Delete Job
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
