import { EventEmitter } from 'events'

import { updateJobProgress, updateJobStatus } from '@/lib/db/jobs'
import type { DatasetConfig, GenerationProgress } from '@/lib/types'

import type { ProviderAdapter } from './adapter-interface'
import { Semaphore } from './concurrency'
import { CostLimiter } from './cost-limiter'
import { OutputWriter } from './output-writer'
import { PromptBuilder } from './prompt-builder'
import { RateLimiter } from './rate-limiter'
import { RetryableError, withRetry } from './retry'

interface EngineOptions {
  concurrency: number
  onProgress?: (progress: GenerationProgress) => void
}

export class GenerationEngine extends EventEmitter {
  private running = false

  private stopSignal = false

  private readonly semaphore: Semaphore

  private readonly rateLimiter = new RateLimiter()

  private readonly costLimiter: CostLimiter

  constructor(
    private readonly dataset: DatasetConfig,
    private readonly adapter: ProviderAdapter,
    private readonly promptBuilder: PromptBuilder,
    private readonly options: EngineOptions,
  ) {
    super()
    const boundedConcurrency = Math.min(10, Math.max(1, options.concurrency || 3))
    this.semaphore = new Semaphore(boundedConcurrency)
    this.costLimiter = new CostLimiter(
      this.dataset.maxCostUsd,
      this.dataset.maxTokensPerExample
        ? this.dataset.maxTokensPerExample * this.dataset.targetSize
        : undefined,
    )
  }

  async start(jobId: string, targetCount: number, startFrom = 0): Promise<void> {
    if (this.running) {
      throw new Error('Generation engine is already running')
    }

    this.running = true
    this.stopSignal = false

    let completed = startFrom
    let errors = 0
    let cumulativeCostUsd = 0
    let cumulativeTokens = 0
    const startedAt = Date.now()
    const writer = new OutputWriter(this.dataset.id, jobId)
    const tasks: Promise<void>[] = []

    await updateJobStatus(jobId, 'running')

    try {
      for (let index = startFrom; index < targetCount; index += 1) {
        if (this.stopSignal) {
          break
        }

        await this.semaphore.acquire()

        if (this.stopSignal) {
          this.semaphore.release()
          break
        }

        const task = this.generateOne(index, writer)
          .then(async (result) => {
            completed += 1
            cumulativeCostUsd += result.costUsd ?? 0
            cumulativeTokens += result.tokensUsed ?? 0

            if (!result.success) {
              errors += 1
            }

            await updateJobProgress(jobId, completed)

            const elapsedSeconds = Math.max(1, (Date.now() - startedAt) / 1000)
            const rate = completed / elapsedSeconds
            const remaining = Math.max(0, targetCount - completed)
            const eta = Math.ceil(remaining / Math.max(rate, 0.0001))

            const progress: GenerationProgress = {
              completed,
              total: targetCount,
              rate,
              eta,
              status: this.stopSignal ? 'paused' : 'running',
              errors,
            }

            this.options.onProgress?.(progress)
            this.emit('progress', progress)

            const limit = this.costLimiter.checkLimit(
              cumulativeCostUsd,
              cumulativeTokens,
            )
            if (limit.exceeded) {
              this.stopSignal = true
              this.emit('limit', limit.reason)
            }
          })
          .finally(() => {
            this.semaphore.release()
          })

        tasks.push(task)
      }

      await Promise.all(tasks)

      if (this.stopSignal) {
        await updateJobStatus(jobId, 'paused')
        this.emit('paused')
        this.emit('state', 'paused')
      } else {
        await updateJobStatus(jobId, 'complete')
        this.emit('complete')
        this.emit('state', 'complete')
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Generation process failed'
      await updateJobStatus(jobId, 'failed', message)
      this.emit('error', error)
      throw error
    } finally {
      this.running = false
    }
  }

  async stop(): Promise<void> {
    this.stopSignal = true

    if (!this.running) {
      return
    }

    await new Promise<void>((resolve) => {
      const interval = setInterval(() => {
        if (!this.running) {
          clearInterval(interval)
          resolve()
        }
      }, 50)
    })
  }

  private async generateOne(index: number, writer: OutputWriter) {
    const userPrompt = this.promptBuilder.buildUserPrompt(index)

    await this.rateLimiter.throttle(this.dataset.providerId)
    this.rateLimiter.recordRequest(this.dataset.providerId)

    try {
      const result = await withRetry(() =>
        this.adapter.generate(userPrompt, {
          model: this.dataset.modelId,
          maxTokens: this.dataset.maxTokensPerExample,
          systemPrompt: this.promptBuilder.buildSystemPrompt(),
        }),
      )

      await writer.write(result)
      return result
    } catch (error) {
      if (error instanceof RetryableError && typeof error.retryAfterMs === 'number') {
        this.rateLimiter.recordRateLimit(this.dataset.providerId, error.retryAfterMs)
      }

      const message =
        error instanceof Error ? error.message : 'Generation request failed'

      const failureResult = {
        success: false,
        input: userPrompt,
        output: '',
        error: message,
        tokensUsed: 0,
        costUsd: 0,
      }

      await writer.write(failureResult)
      return failureResult
    }
  }
}
