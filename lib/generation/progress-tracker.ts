import { updateJobProgress } from '@/lib/db/jobs'
import type { GenerationProgress } from '@/lib/types/generation'

export class ProgressTracker {
  private readonly encoder = new TextEncoder()

  private readonly sseClients = new Map<
    string,
    ReadableStreamDefaultController<Uint8Array>
  >()

  private readonly latestProgress = new Map<string, GenerationProgress>()

  subscribe(
    jobId: string,
    controller: ReadableStreamDefaultController<Uint8Array>,
  ): void {
    const existing = this.sseClients.get(jobId)
    if (existing && existing !== controller) {
      try {
        existing.close()
      } catch {
        // no-op
      }
    }

    this.sseClients.set(jobId, controller)
  }

  unsubscribe(jobId: string): void {
    this.sseClients.delete(jobId)
  }

  publish(jobId: string, progress: GenerationProgress): void {
    this.latestProgress.set(jobId, progress)

    void updateJobProgress(jobId, progress.completed).catch(() => {
      // no-op: progress persistence should not break stream delivery
    })

    const controller = this.sseClients.get(jobId)
    if (!controller) {
      return
    }

    try {
      controller.enqueue(this.encoder.encode(this.formatSSEEvent(progress)))

      if (
        progress.status === 'complete' ||
        progress.status === 'paused' ||
        progress.status === 'failed'
      ) {
        controller.close()
        this.sseClients.delete(jobId)
      }
    } catch {
      this.sseClients.delete(jobId)
    }
  }

  formatSSEEvent(progress: GenerationProgress): string {
    return `data: ${JSON.stringify(progress)}\n\n`
  }

  getLatestProgress(jobId: string): GenerationProgress | null {
    return this.latestProgress.get(jobId) ?? null
  }
}

export const progressTracker = new ProgressTracker()
