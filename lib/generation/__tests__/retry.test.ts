import {
  NonRetryableError,
  RetryableError,
  withRetry,
} from '@/lib/generation/retry'

describe('withRetry', () => {
  it('retries retryable errors and eventually succeeds', async () => {
    const fn = jest
      .fn<Promise<string>, []>()
      .mockRejectedValueOnce(new RetryableError('rate limit', 1))
      .mockResolvedValue('ok')

    await expect(
      withRetry(fn, {
        maxRetries: 3,
        baseDelayMs: 1,
        maxDelayMs: 2,
        jitter: false,
      }),
    ).resolves.toBe('ok')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('does not retry non-retryable errors', async () => {
    const fn = jest
      .fn<Promise<string>, []>()
      .mockRejectedValue(new NonRetryableError('unauthorized'))

    const promise = withRetry(fn)

    await expect(promise).rejects.toThrow('unauthorized')
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('stops after max retries', async () => {
    const fn = jest
      .fn<Promise<string>, []>()
      .mockRejectedValue(new RetryableError('service unavailable'))

    await expect(
      withRetry(fn, {
        maxRetries: 2,
        baseDelayMs: 1,
        maxDelayMs: 2,
        jitter: false,
      }),
    ).rejects.toThrow('service unavailable')
    expect(fn).toHaveBeenCalledTimes(3)
  })
})
