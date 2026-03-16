/**
 * Tests for the first-launch setup status module.
 *
 * These tests mock the Prisma client to verify that
 * isFirstLaunch() and getSetupStatus() return the correct
 * values based on database state.
 */

const mockCount = jest.fn()
const mockFindMany = jest.fn()

jest.mock('@/lib/db/client', () => ({
  prisma: {
    provider: { count: (...args: unknown[]) => mockCount('provider', ...args) },
    dataset: { count: (...args: unknown[]) => mockCount('dataset', ...args) },
    generationJob: {
      count: (...args: unknown[]) => mockCount('generationJob', ...args),
      findMany: (...args: unknown[]) => mockFindMany('generationJob', ...args),
    },
    example: { count: (...args: unknown[]) => mockCount('example', ...args) },
  },
  enableWalMode: jest.fn().mockResolvedValue(undefined),
}))

import { getSetupStatus, isFirstLaunch, getDashboardStats } from '../first-launch'

describe('isFirstLaunch', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('returns true when no providers exist', async () => {
    mockCount.mockResolvedValueOnce(0)

    const result = await isFirstLaunch()
    expect(result).toBe(true)
    expect(mockCount).toHaveBeenCalledWith('provider')
  })

  it('returns false when providers exist', async () => {
    mockCount.mockResolvedValueOnce(2)

    const result = await isFirstLaunch()
    expect(result).toBe(false)
  })
})

describe('getSetupStatus', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('returns correct status when app is empty', async () => {
    mockCount
      .mockResolvedValueOnce(0) // providers
      .mockResolvedValueOnce(0) // datasets
      .mockResolvedValueOnce(0) // completed jobs

    const status = await getSetupStatus()
    expect(status).toEqual({
      hasProviders: false,
      hasDatasets: false,
      hasCompletedGeneration: false,
    })
  })

  it('returns correct status when providers and datasets exist', async () => {
    mockCount
      .mockResolvedValueOnce(2) // providers
      .mockResolvedValueOnce(3) // datasets
      .mockResolvedValueOnce(1) // completed jobs

    const status = await getSetupStatus()
    expect(status).toEqual({
      hasProviders: true,
      hasDatasets: true,
      hasCompletedGeneration: true,
    })
  })

  it('returns hasCompletedGeneration false when no jobs are complete', async () => {
    mockCount
      .mockResolvedValueOnce(1) // providers
      .mockResolvedValueOnce(1) // datasets
      .mockResolvedValueOnce(0) // completed jobs

    const status = await getSetupStatus()
    expect(status.hasCompletedGeneration).toBe(false)
  })
})

describe('getDashboardStats', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('returns aggregate stats', async () => {
    const mockJobs = [
      {
        id: 'job-1',
        status: 'complete',
        progress: 100,
        totalTarget: 100,
        createdAt: new Date(),
        dataset: { id: 'ds-1', name: 'Test Dataset' },
      },
    ]

    mockCount
      .mockResolvedValueOnce(2) // connected providers
      .mockResolvedValueOnce(5) // datasets
      .mockResolvedValueOnce(500) // examples
    mockFindMany.mockResolvedValueOnce(mockJobs)

    const stats = await getDashboardStats()
    expect(stats.providerCount).toBe(2)
    expect(stats.datasetCount).toBe(5)
    expect(stats.totalExamples).toBe(500)
    expect(stats.recentJobs).toHaveLength(1)
    expect(stats.recentJobs[0].dataset.name).toBe('Test Dataset')
  })

  it('returns empty stats when no data exists', async () => {
    mockCount
      .mockResolvedValueOnce(0) // connected providers
      .mockResolvedValueOnce(0) // datasets
      .mockResolvedValueOnce(0) // examples
    mockFindMany.mockResolvedValueOnce([])

    const stats = await getDashboardStats()
    expect(stats.providerCount).toBe(0)
    expect(stats.datasetCount).toBe(0)
    expect(stats.totalExamples).toBe(0)
    expect(stats.recentJobs).toHaveLength(0)
  })
})
