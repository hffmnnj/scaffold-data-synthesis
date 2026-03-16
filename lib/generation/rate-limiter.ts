interface ProviderWindowState {
  windowStartMs: number
  count: number
  blockedUntilMs: number
}

interface RateLimiterOptions {
  perMinuteLimit: number
  safetyThreshold: number
}

const WINDOW_MS = 60_000

export class RateLimiter {
  private readonly states = new Map<string, ProviderWindowState>()

  private readonly options: RateLimiterOptions

  constructor(options?: Partial<RateLimiterOptions>) {
    this.options = {
      perMinuteLimit: options?.perMinuteLimit ?? 60,
      safetyThreshold: options?.safetyThreshold ?? 0.9,
    }
  }

  private getState(providerId: string): ProviderWindowState {
    const now = Date.now()
    const existing = this.states.get(providerId)

    if (!existing) {
      const next: ProviderWindowState = {
        windowStartMs: now,
        count: 0,
        blockedUntilMs: 0,
      }
      this.states.set(providerId, next)
      return next
    }

    if (now - existing.windowStartMs >= WINDOW_MS) {
      existing.windowStartMs = now
      existing.count = 0
    }

    return existing
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, ms)
    })
  }

  async throttle(providerId: string): Promise<void> {
    const state = this.getState(providerId)
    const now = Date.now()

    if (state.blockedUntilMs > now) {
      await this.sleep(state.blockedUntilMs - now)
      return
    }

    const thresholdCount = Math.floor(
      this.options.perMinuteLimit * this.options.safetyThreshold,
    )

    if (state.count >= thresholdCount) {
      const waitMs = Math.max(0, state.windowStartMs + WINDOW_MS - now)
      if (waitMs > 0) {
        await this.sleep(waitMs)
      }
    }
  }

  recordRequest(providerId: string): void {
    const state = this.getState(providerId)
    state.count += 1
  }

  recordRateLimit(providerId: string, retryAfterMs: number): void {
    const state = this.getState(providerId)
    state.blockedUntilMs = Math.max(state.blockedUntilMs, Date.now() + retryAfterMs)
  }
}
