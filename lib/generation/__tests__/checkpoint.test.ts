import {
  clearCheckpoint,
  loadCheckpoint,
  saveCheckpoint,
} from '@/lib/generation/checkpoint'

const mockGetJob = jest.fn()
const mockSaveJobCheckpoint = jest.fn().mockResolvedValue(undefined)
const mockClearJobCheckpoint = jest.fn().mockResolvedValue(undefined)

jest.mock('@/lib/db/jobs', () => ({
  getJob: (...args: unknown[]) => mockGetJob(...args),
  saveJobCheckpoint: (...args: unknown[]) => mockSaveJobCheckpoint(...args),
  clearJobCheckpoint: (...args: unknown[]) => mockClearJobCheckpoint(...args),
}))

describe('checkpoint helpers', () => {
  beforeEach(() => {
    mockGetJob.mockReset()
    mockSaveJobCheckpoint.mockClear()
    mockClearJobCheckpoint.mockClear()
  })

  it('saves checkpoint payload with serialized date', async () => {
    const savedAt = new Date('2026-03-16T12:00:00.000Z')

    await saveCheckpoint('job-1', {
      completedCount: 12,
      lastPromptIndex: 11,
      savedAt,
    })

    expect(mockSaveJobCheckpoint).toHaveBeenCalledWith('job-1', {
      completedCount: 12,
      lastPromptIndex: 11,
      savedAt: '2026-03-16T12:00:00.000Z',
    })
  })

  it('loads checkpoint payload and hydrates savedAt date', async () => {
    mockGetJob.mockResolvedValue({
      id: 'job-1',
      checkpoint: JSON.stringify({
        completedCount: 20,
        lastPromptIndex: 19,
        savedAt: '2026-03-16T13:00:00.000Z',
      }),
    })

    const checkpoint = await loadCheckpoint('job-1')

    expect(checkpoint).not.toBeNull()
    expect(checkpoint?.completedCount).toBe(20)
    expect(checkpoint?.lastPromptIndex).toBe(19)
    expect(checkpoint?.savedAt.toISOString()).toBe('2026-03-16T13:00:00.000Z')
  })

  it('returns null when checkpoint is missing or invalid', async () => {
    mockGetJob.mockResolvedValueOnce({ id: 'job-1', checkpoint: null })
    await expect(loadCheckpoint('job-1')).resolves.toBeNull()

    mockGetJob.mockResolvedValueOnce({ id: 'job-1', checkpoint: 'not-json' })
    await expect(loadCheckpoint('job-1')).resolves.toBeNull()
  })

  it('clears checkpoint', async () => {
    await clearCheckpoint('job-1')
    expect(mockClearJobCheckpoint).toHaveBeenCalledWith('job-1')
  })
})
