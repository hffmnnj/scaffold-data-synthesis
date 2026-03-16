import { CostLimiter } from '@/lib/generation/cost-limiter'

describe('CostLimiter', () => {
  it('returns exceeded when max cost is surpassed', () => {
    const limiter = new CostLimiter(5)
    const result = limiter.checkLimit(5.5, 1000)

    expect(result.exceeded).toBe(true)
    expect(result.reason).toContain('Maximum cost exceeded')
  })

  it('returns exceeded when max tokens are surpassed', () => {
    const limiter = new CostLimiter(undefined, 100)
    const result = limiter.checkLimit(0.1, 120)

    expect(result.exceeded).toBe(true)
    expect(result.reason).toContain('Maximum token limit exceeded')
  })

  it('returns not exceeded when under limits', () => {
    const limiter = new CostLimiter(5, 100)
    const result = limiter.checkLimit(2, 80)

    expect(result).toEqual({ exceeded: false })
  })
})
