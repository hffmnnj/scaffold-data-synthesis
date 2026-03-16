import { progressTracker, ProgressTracker } from '@/lib/generation/progress-tracker'
import type { GenerationProgress } from '@/lib/types/generation'

const mockUpdateJobProgress = jest.fn().mockResolvedValue(undefined)

jest.mock('@/lib/db/jobs', () => ({
  updateJobProgress: (...args: unknown[]) => mockUpdateJobProgress(...args),
}))

function createProgress(overrides?: Partial<GenerationProgress>): GenerationProgress {
  return {
    completed: 10,
    total: 100,
    rate: 0.2,
    eta: 450,
    status: 'running',
    errors: 0,
    ...overrides,
  }
}

describe('ProgressTracker', () => {
  beforeEach(() => {
    mockUpdateJobProgress.mockClear()
  })

  it('subscribes and unsubscribes clients', () => {
    const tracker = new ProgressTracker()
    const enqueue = jest.fn()

    const controller = {
      enqueue,
      close: jest.fn(),
    } as unknown as ReadableStreamDefaultController<Uint8Array>

    tracker.subscribe('job-1', controller)
    tracker.publish('job-1', createProgress())
    expect(enqueue).toHaveBeenCalledTimes(1)

    tracker.unsubscribe('job-1')
    tracker.publish('job-1', createProgress({ completed: 11 }))
    expect(enqueue).toHaveBeenCalledTimes(1)
  })

  it('formats SSE events correctly', () => {
    const tracker = new ProgressTracker()
    const progress = createProgress()

    const event = tracker.formatSSEEvent(progress)

    expect(event).toBe(`data: ${JSON.stringify(progress)}\n\n`)
  })

  it('publish stores latest progress and persists completed count', () => {
    const progress = createProgress({ completed: 42 })
    progressTracker.publish('job-abc', progress)

    expect(progressTracker.getLatestProgress('job-abc')).toEqual(progress)
    expect(mockUpdateJobProgress).toHaveBeenCalledWith('job-abc', 42)
  })
})
