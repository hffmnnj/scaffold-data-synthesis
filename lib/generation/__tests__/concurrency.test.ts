import { Semaphore } from '@/lib/generation/concurrency'

describe('Semaphore', () => {
  it('limits concurrent access to configured permits', async () => {
    const semaphore = new Semaphore(2)
    let active = 0
    let maxActive = 0

    const jobs = Array.from({ length: 6 }, async () => {
      await semaphore.acquire()
      active += 1
      maxActive = Math.max(maxActive, active)

      await new Promise((resolve) => {
        setTimeout(resolve, 15)
      })

      active -= 1
      semaphore.release()
    })

    await Promise.all(jobs)
    expect(maxActive).toBeLessThanOrEqual(2)
  })
})
