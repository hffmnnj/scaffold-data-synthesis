import { enableWalMode, prisma } from '@/lib/db/client'

export interface SetupStatus {
  hasProviders: boolean
  hasDatasets: boolean
  hasCompletedGeneration: boolean
}

/**
 * Checks if the app is being launched for the first time
 * (no providers have been configured yet).
 */
export async function isFirstLaunch(): Promise<boolean> {
  await enableWalMode()
  const count = await prisma.provider.count()
  return count === 0
}

/**
 * Returns the current setup status for the dashboard.
 * Used to decide whether to show the first-launch wizard
 * or the regular dashboard with stats.
 */
export async function getSetupStatus(): Promise<SetupStatus> {
  await enableWalMode()

  const [providerCount, datasetCount, completedJobCount] = await Promise.all([
    prisma.provider.count(),
    prisma.dataset.count(),
    prisma.generationJob.count({ where: { status: 'complete' } }),
  ])

  return {
    hasProviders: providerCount > 0,
    hasDatasets: datasetCount > 0,
    hasCompletedGeneration: completedJobCount > 0,
  }
}

export interface DashboardStats {
  providerCount: number
  datasetCount: number
  totalExamples: number
  recentJobs: Array<{
    id: string
    status: string
    progress: number
    totalTarget: number
    createdAt: Date
    dataset: { id: string; name: string }
  }>
}

/**
 * Fetches aggregate stats for the dashboard home page.
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  await enableWalMode()

  const [providerCount, datasetCount, totalExamples, recentJobs] =
    await Promise.all([
      prisma.provider.count({ where: { status: 'connected' } }),
      prisma.dataset.count(),
      prisma.example.count(),
      prisma.generationJob.findMany({
        orderBy: { createdAt: 'desc' },
        take: 3,
        include: {
          dataset: { select: { id: true, name: true } },
        },
      }),
    ])

  return {
    providerCount,
    datasetCount,
    totalExamples,
    recentJobs,
  }
}
