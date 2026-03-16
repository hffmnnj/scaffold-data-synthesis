import { NextResponse } from 'next/server'

import { getDataset, updateDataset } from '@/lib/db/datasets'
import { getActiveJobForDataset, getJob, updateJobStatus } from '@/lib/db/jobs'
import { clearCheckpoint, loadCheckpoint } from '@/lib/generation/checkpoint'
import { getAdapter } from '@/lib/generation/adapter-factory'
import { toDatasetConfig } from '@/lib/generation/dataset-config'
import { GenerationEngine } from '@/lib/generation/engine'
import {
  getEngine,
  registerEngine,
  unregisterEngine,
} from '@/lib/generation/job-registry'
import { progressTracker } from '@/lib/generation/progress-tracker'
import { PromptBuilder } from '@/lib/generation/prompt-builder'
import type { GenerationProgress } from '@/lib/types/generation'

interface RouteContext {
  params: {
    datasetId: string
  }
}

function publishFinal(jobId: string, payload: {
  completed: number
  total: number
  status: 'paused' | 'complete' | 'failed'
  errors: number
}): void {
  const finalProgress: GenerationProgress = {
    completed: payload.completed,
    total: payload.total,
    rate: 0,
    eta: 0,
    status: payload.status,
    errors: payload.errors,
  }

  progressTracker.publish(jobId, finalProgress)
}

export async function POST(
  _request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const dataset = await getDataset(params.datasetId)
    if (!dataset) {
      return NextResponse.json({ error: 'Dataset not found' }, { status: 404 })
    }

    if (getEngine(dataset.id)) {
      return NextResponse.json(
        { error: 'Generation is already running for this dataset' },
        { status: 409 },
      )
    }

    const activeJob = await getActiveJobForDataset(dataset.id)
    if (!activeJob) {
      return NextResponse.json(
        { error: 'No resumable generation job found' },
        { status: 404 },
      )
    }

    if (activeJob.status !== 'paused') {
      return NextResponse.json(
        { error: 'Only paused jobs can be resumed' },
        { status: 409 },
      )
    }

    const checkpoint = await loadCheckpoint(activeJob.id)
    const startFrom = checkpoint?.completedCount ?? activeJob.progress

    const adapter = await getAdapter(dataset.providerId)
    const datasetConfig = toDatasetConfig(dataset)
    const promptBuilder = new PromptBuilder(datasetConfig)
    const engine = new GenerationEngine(datasetConfig, adapter, promptBuilder, {
      concurrency: dataset.concurrency,
    })

    registerEngine(dataset.id, engine)
    await updateDataset(dataset.id, { status: 'generating' })

    engine.on('progress', (progress: GenerationProgress) => {
      progressTracker.publish(activeJob.id, progress)
    })

    engine.on('paused', async () => {
      await updateDataset(dataset.id, { status: 'locked' })
      unregisterEngine(dataset.id)

      const latest = await getJob(activeJob.id)
      if (latest) {
        publishFinal(activeJob.id, {
          completed: latest.progress,
          total: latest.totalTarget,
          status: 'paused',
          errors: latest.errorMessage ? 1 : 0,
        })
      }
    })

    engine.on('complete', async () => {
      await updateDataset(dataset.id, { status: 'complete' })
      await clearCheckpoint(activeJob.id)
      unregisterEngine(dataset.id)

      const latest = await getJob(activeJob.id)
      if (latest) {
        publishFinal(activeJob.id, {
          completed: latest.progress,
          total: latest.totalTarget,
          status: 'complete',
          errors: latest.errorMessage ? 1 : 0,
        })
      }
    })

    engine.on('error', async (error: unknown) => {
      const message =
        error instanceof Error ? error.message : 'Generation process failed'
      await updateJobStatus(activeJob.id, 'failed', message)
      await updateDataset(dataset.id, { status: 'locked' })
      unregisterEngine(dataset.id)

      const latest = await getJob(activeJob.id)
      if (latest) {
        publishFinal(activeJob.id, {
          completed: latest.progress,
          total: latest.totalTarget,
          status: 'failed',
          errors: latest.errorMessage ? 1 : 0,
        })
      }
    })

    void engine.start(activeJob.id, dataset.targetSize, startFrom).catch(() => {
      // status handling is done in engine event listeners
    })

    return NextResponse.json({
      status: 'running',
      resumedFrom: startFrom,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to resume job'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
