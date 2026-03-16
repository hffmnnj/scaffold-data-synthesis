import { NextResponse } from 'next/server'

import { getDataset, updateDataset } from '@/lib/db/datasets'
import {
  createJob,
  getActiveJobForDataset,
  getJob,
  updateJobStatus,
} from '@/lib/db/jobs'
import { clearCheckpoint, loadCheckpoint } from '@/lib/generation/checkpoint'
import { getAdapter } from '@/lib/generation/adapter-factory'
import { toDatasetConfig } from '@/lib/generation/dataset-config'
import { checkDiskSpace } from '@/lib/generation/disk-check'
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

export async function POST(
  _request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const dataset = await getDataset(params.datasetId)
    if (!dataset) {
      return NextResponse.json({ error: 'Dataset not found' }, { status: 404 })
    }

    if (dataset.status !== 'locked' && dataset.status !== 'generating') {
      return NextResponse.json(
        { error: 'Dataset must be locked before generation starts' },
        { status: 409 },
      )
    }

    const existingEngine = getEngine(dataset.id)
    if (existingEngine) {
      return NextResponse.json(
        { error: 'Generation is already running for this dataset' },
        { status: 409 },
      )
    }

    // Check disk space before starting generation
    const diskInfo = await checkDiskSpace(dataset.targetSize)
    if (diskInfo.warningLevel === 'critical') {
      return NextResponse.json(
        {
          error: 'Insufficient disk space to start generation',
          availableGb: diskInfo.availableGb,
          requiredBytes: diskInfo.requiredBytes,
        },
        { status: 507 },
      )
    }

    const activeJob = await getActiveJobForDataset(dataset.id)
    if (activeJob?.status === 'paused') {
      const checkpoint = await loadCheckpoint(activeJob.id)
      if (checkpoint) {
        return NextResponse.json(
          {
            error: 'A paused generation job already exists for this dataset',
            resumeAvailable: true,
            jobId: activeJob.id,
            resumedFrom: checkpoint.completedCount,
          },
          { status: 409 },
        )
      }
    }

    const shouldCreateNewJob = activeJob?.status === 'paused'
    const job =
      !activeJob || shouldCreateNewJob
        ? await createJob(dataset.id, dataset.targetSize)
        : activeJob
    const startFrom = shouldCreateNewJob ? 0 : job.progress

    const adapter = await getAdapter(dataset.providerId)
    const datasetConfig = toDatasetConfig(dataset)
    const promptBuilder = new PromptBuilder(datasetConfig)
    const engine = new GenerationEngine(datasetConfig, adapter, promptBuilder, {
      concurrency: dataset.concurrency,
    })

    registerEngine(dataset.id, engine)
    await updateDataset(dataset.id, { status: 'generating' })

    engine.on('progress', (progress: GenerationProgress) => {
      progressTracker.publish(job.id, progress)
    })

    engine.on('complete', async () => {
      await updateDataset(dataset.id, { status: 'complete' })
      await clearCheckpoint(job.id)
      unregisterEngine(dataset.id)

      const latest = await getJob(job.id)
      if (latest) {
        progressTracker.publish(job.id, {
          completed: latest.progress,
          total: latest.totalTarget,
          rate: 0,
          eta: 0,
          status: 'complete',
          errors: latest.errorMessage ? 1 : 0,
        })
      }
    })

    engine.on('paused', async () => {
      await updateDataset(dataset.id, { status: 'locked' })
      unregisterEngine(dataset.id)

      const latest = await getJob(job.id)
      if (latest) {
        progressTracker.publish(job.id, {
          completed: latest.progress,
          total: latest.totalTarget,
          rate: 0,
          eta: 0,
          status: 'paused',
          errors: latest.errorMessage ? 1 : 0,
        })
      }
    })

    engine.on('error', async (error: unknown) => {
      const message =
        error instanceof Error ? error.message : 'Generation process failed'
      await updateJobStatus(job.id, 'failed', message)
      await updateDataset(dataset.id, { status: 'locked' })
      unregisterEngine(dataset.id)

      const latest = await getJob(job.id)
      if (latest) {
        progressTracker.publish(job.id, {
          completed: latest.progress,
          total: latest.totalTarget,
          rate: 0,
          eta: 0,
          status: 'failed',
          errors: latest.errorMessage ? 1 : 0,
        })
      }
    })

    void engine.start(job.id, dataset.targetSize, startFrom).catch(() => undefined)

    return NextResponse.json({
      jobId: job.id,
      status: 'running',
      ...(diskInfo.warningLevel === 'low'
        ? {
            diskWarning: `Running low on disk space. ${diskInfo.availableGb} GB available.`,
          }
        : {}),
    })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to start generation'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
