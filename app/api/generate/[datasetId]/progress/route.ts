import { getDataset } from '@/lib/db/datasets'
import { getActiveJobForDataset, listJobs } from '@/lib/db/jobs'
import { progressTracker } from '@/lib/generation/progress-tracker'
import type { GenerationProgress } from '@/lib/types/generation'

interface RouteContext {
  params: {
    datasetId: string
  }
}

function toProgress(payload: {
  progress: number
  totalTarget: number
  status: string
  errorMessage: string | null
}): GenerationProgress {
  const status =
    payload.status === 'pending' ||
    payload.status === 'running' ||
    payload.status === 'paused' ||
    payload.status === 'complete' ||
    payload.status === 'failed'
      ? payload.status
      : 'failed'

  return {
    completed: payload.progress,
    total: payload.totalTarget,
    rate: 0,
    eta: 0,
    status,
    errors: payload.errorMessage ? 1 : 0,
  }
}

export async function GET(
  request: Request,
  { params }: RouteContext,
): Promise<Response> {
  const dataset = await getDataset(params.datasetId)
  if (!dataset) {
    return new Response('Dataset not found', { status: 404 })
  }

  const activeJob = await getActiveJobForDataset(params.datasetId)
  const latestJob = activeJob ?? (await listJobs(params.datasetId))[0]

  if (!latestJob) {
    return new Response('No generation jobs found for dataset', { status: 404 })
  }

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder()
      const initialProgress = toProgress({
        progress: latestJob.progress,
        totalTarget: latestJob.totalTarget,
        status: latestJob.status,
        errorMessage: latestJob.errorMessage,
      })

      controller.enqueue(
        encoder.encode(progressTracker.formatSSEEvent(initialProgress)),
      )

      if (
        initialProgress.status === 'complete' ||
        initialProgress.status === 'paused' ||
        initialProgress.status === 'failed'
      ) {
        controller.close()
        return
      }

      const jobId = latestJob.id
      progressTracker.subscribe(jobId, controller)

      const keepAlive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(': keepalive\n\n'))
        } catch {
          clearInterval(keepAlive)
        }
      }, 15000)

      const cleanup = () => {
        clearInterval(keepAlive)
        progressTracker.unsubscribe(jobId)
      }

      request.signal.addEventListener('abort', cleanup, { once: true })
    },
    cancel() {
      progressTracker.unsubscribe(latestJob.id)
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  })
}
