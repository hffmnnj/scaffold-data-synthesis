'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowRight,
  Database,
  Download,
  Plug,
  Sparkles,
} from 'lucide-react'

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Spinner,
} from '@/components/ui'
import { FirstLaunchWizard } from '@/components/setup/first-launch-wizard'

interface RecentJob {
  id: string
  status: string
  progress: number
  totalTarget: number
  createdAt: string
  dataset: { id: string; name: string }
}

interface SetupStatusResponse {
  hasProviders: boolean
  hasDatasets: boolean
  hasCompletedGeneration: boolean
  stats: {
    providerCount: number
    datasetCount: number
    totalExamples: number
    recentJobs: RecentJob[]
  }
}

const STATUS_BADGE_VARIANT: Record<string, 'default' | 'success' | 'warning' | 'destructive'> = {
  pending: 'default',
  running: 'warning',
  paused: 'warning',
  complete: 'success',
  failed: 'destructive',
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<SetupStatusResponse | null>(null)

  useEffect(() => {
    async function fetchStatus() {
      try {
        const response = await fetch('/api/setup/status')
        if (response.ok) {
          const payload = (await response.json()) as SetupStatusResponse
          setData(payload)
        }
      } finally {
        setLoading(false)
      }
    }

    void fetchStatus()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Spinner size="lg" />
      </div>
    )
  }

  // Show first-launch wizard if no providers are connected
  if (!data?.hasProviders) {
    return <FirstLaunchWizard />
  }

  const stats = data.stats

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
        <p className="mt-1 text-muted-foreground">
          Your synthetic dataset generation overview.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Connected Providers
            </CardTitle>
            <Plug className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.providerCount}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Cloud &amp; local LLM providers
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Datasets
            </CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.datasetCount}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Created dataset configurations
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Examples Generated
            </CardTitle>
            <Sparkles className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.totalExamples.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Total synthetic examples
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Recent Activity
          </CardTitle>
          <Link href="/dashboard/generate">
            <Button variant="ghost" size="sm">
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {stats.recentJobs.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              No generation jobs yet. Create and lock a dataset to start generating.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.recentJobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between rounded-md border p-3"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-medium">{job.dataset.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {job.progress} / {job.totalTarget} examples
                    </p>
                  </div>
                  <Badge variant={STATUS_BADGE_VARIANT[job.status] ?? 'default'}>
                    {job.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/dashboard/providers">
          <Card className="cursor-pointer transition-colors hover:bg-accent/50">
            <CardContent className="flex items-center gap-3 p-4">
              <Plug className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium">Manage Providers</span>
            </CardContent>
          </Card>
        </Link>
        <Link href="/dashboard/datasets/new">
          <Card className="cursor-pointer transition-colors hover:bg-accent/50">
            <CardContent className="flex items-center gap-3 p-4">
              <Database className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium">New Dataset</span>
            </CardContent>
          </Card>
        </Link>
        <Link href="/dashboard/export">
          <Card className="cursor-pointer transition-colors hover:bg-accent/50">
            <CardContent className="flex items-center gap-3 p-4">
              <Download className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium">Export Data</span>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  )
}
