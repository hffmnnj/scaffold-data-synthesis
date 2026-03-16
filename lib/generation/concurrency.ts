interface Waiter {
  resolve: () => void
}

export class Semaphore {
  private currentPermits: number

  private readonly waiters: Waiter[] = []

  constructor(private readonly permits: number) {
    if (!Number.isInteger(permits) || permits < 1) {
      throw new Error('Semaphore permits must be a positive integer')
    }

    this.currentPermits = permits
  }

  async acquire(): Promise<void> {
    if (this.currentPermits > 0) {
      this.currentPermits -= 1
      return
    }

    await new Promise<void>((resolve) => {
      this.waiters.push({ resolve })
    })
  }

  release(): void {
    const waiter = this.waiters.shift()

    if (waiter) {
      waiter.resolve()
      return
    }

    this.currentPermits += 1

    if (this.currentPermits > this.permits) {
      this.currentPermits = this.permits
    }
  }
}
