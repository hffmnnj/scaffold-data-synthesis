import { RateLimiter } from '@/lib/generation/rate-limiter'

describe('RateLimiter', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    jest.setSystemTime(new Date('2026-01-01T00:00:00.000Z'))
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('throttles when request count approaches configured limit', async () => {
    const limiter = new RateLimiter({ perMinuteLimit: 10, safetyThreshold: 0.5 })

    for (let i = 0; i < 5; i += 1) {
      limiter.recordRequest('provider-1')
    }

    const throttled = limiter.throttle('provider-1')
    jest.advanceTimersByTime(60_000)

    await expect(throttled).resolves.toBeUndefined()
  })

  it('respects explicit rate-limit retry window', async () => {
    const limiter = new RateLimiter()
    limiter.recordRateLimit('provider-1', 2_000)

    const throttled = limiter.throttle('provider-1')
    jest.advanceTimersByTime(2_000)

    await expect(throttled).resolves.toBeUndefined()
  })
})
