export interface RetryOptions {
  maxRetries: number
  baseDelayMs: number
  maxDelayMs: number
  jitter: boolean
}

const DEFAULT_OPTIONS: RetryOptions = {
  maxRetries: 5,
  baseDelayMs: 1000,
  maxDelayMs: 60_000,
  jitter: true,
}

export class RetryableError extends Error {
  constructor(
    message: string,
    public readonly retryAfterMs?: number,
  ) {
    super(message)
    this.name = 'RetryableError'
  }
}

export class NonRetryableError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NonRetryableError'
  }
}

export function isRetryableStatus(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504
}

export function isNonRetryableStatus(status: number): boolean {
  return status === 400 || status === 401 || status === 403 || status === 404
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

function calculateDelay(
  attempt: number,
  options: RetryOptions,
  retryAfterMs?: number,
): number {
  if (typeof retryAfterMs === 'number' && retryAfterMs > 0) {
    return Math.min(retryAfterMs, options.maxDelayMs)
  }

  const baseDelay = Math.min(
    options.baseDelayMs * 2 ** Math.max(0, attempt - 1),
    options.maxDelayMs,
  )

  if (!options.jitter) {
    return baseDelay
  }

  const jitterScale = 0.5 + Math.random() * 0.5
  return Math.floor(baseDelay * jitterScale)
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  options?: Partial<RetryOptions>,
): Promise<T> {
  const merged: RetryOptions = { ...DEFAULT_OPTIONS, ...options }
  let attempt = 0

  while (true) {
    attempt += 1

    try {
      return await fn()
    } catch (error) {
      if (error instanceof NonRetryableError) {
        throw error
      }

      if (!(error instanceof RetryableError)) {
        throw error
      }

      if (attempt > merged.maxRetries) {
        throw error
      }

      const delay = calculateDelay(attempt, merged, error.retryAfterMs)
      await sleep(delay)
    }
  }
}
