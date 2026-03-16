'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Sparkles } from 'lucide-react'

import { ProgressBar } from '@/components/generation/progress-bar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui'
import type { JobStatus } from '@/lib/types/generation'

import { JobCard, type JobListItem } from './job-card'

interface JobsResponse {
  jobs: Array<{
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
  }>
}

export function JobHistory() {
  const [jobs, setJobs] = useState<JobListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadJobs = useCallback(async () => {
    try {
      const response = await fetch('/api/generate', { cache: 'no-store' })
      if (!response.ok) {
        const payload = (await response.json()) as { error?: string }
        throw new Error(payload.error ?? 'Failed to load generation jobs')
      }

      const payload = (await response.json()) as JobsResponse
      setJobs(payload.jobs)
      setError(null)
    } catch (loadError) {
      const message =
        loadError instanceof Error
          ? loadError.message
          : 'Failed to load generation jobs'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadJobs()
  }, [loadJobs])

  const hasRunningJob = useMemo(
    () => jobs.some((job) => job.status === 'running'),
    [jobs],
  )

  useEffect(() => {
    if (!hasRunningJob) {
      return
    }

    const interval = window.setInterval(() => {
      void loadJobs()
    }, 5000)

    return () => {
      window.clearInterval(interval)
    }
  }, [hasRunningJob, loadJobs])

  const activeJobs = jobs.filter(
    (job) => job.status === 'running' || job.status === 'paused',
  )
  const completedJobs = jobs.filter((job) => job.status === 'complete')
  const failedJobs = jobs.filter((job) => job.status === 'failed')

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading jobs...</p>
  }

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>
  }

  if (jobs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
        <Sparkles className="h-10 w-10 text-muted-foreground/50" />
        <h3 className="mt-4 text-lg font-semibold">No generation jobs yet</h3>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Create and lock a dataset configuration, then start generating
          synthetic examples. Your generation history will appear here.
        </p>
        <a href="/dashboard/datasets" className="mt-4">
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
          >
            Go to Datasets
          </button>
        </a>
      </div>
    )
  }

  const primaryActiveJob = activeJobs[0] ?? null

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="text-lg font-semibold">Active Job</h3>

        {primaryActiveJob ? (
          <Card>
            <CardHeader className="space-y-1">
              <CardTitle className="text-base">{primaryActiveJob.dataset.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ProgressBar datasetId={primaryActiveJob.datasetId} />
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              No active generation jobs.
            </CardContent>
          </Card>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="text-lg font-semibold">Job History</h3>

        <div className="space-y-4">
          {completedJobs.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm font-medium">Completed</p>
              <div className="space-y-3">
                {completedJobs.map((job) => (
                  <JobCard key={job.id} job={job} onRefresh={() => void loadJobs()} />
                ))}
              </div>
            </div>
          ) : null}

          {failedJobs.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm font-medium">Failed</p>
              <div className="space-y-3">
                {failedJobs.map((job) => (
                  <JobCard key={job.id} job={job} onRefresh={() => void loadJobs()} />
                ))}
              </div>
            </div>
          ) : null}

          {activeJobs.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm font-medium">Active</p>
              <div className="space-y-3">
                {activeJobs.map((job) => (
                  <JobCard key={job.id} job={job} onRefresh={() => void loadJobs()} />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  )
}
