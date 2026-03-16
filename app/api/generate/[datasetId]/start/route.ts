import { NextResponse } from 'next/server'

import { getDataset, updateDataset } from '@/lib/db/datasets'
import { createJob, getActiveJobForDataset, getJob } from '@/lib/db/jobs'
import { getAdapter } from '@/lib/generation/adapter-factory'
import { toDatasetConfig } from '@/lib/generation/dataset-config'
import { GenerationEngine } from '@/lib/generation/engine'
import {
  getEngine,
  registerEngine,
  unregisterEngine,
} from '@/lib/generation/job-registry'
import { PromptBuilder } from '@/lib/generation/prompt-builder'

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

    const activeJob = await getActiveJobForDataset(dataset.id)
    const job = activeJob ?? (await createJob(dataset.id, dataset.targetSize))
    const startFrom = job.progress

    const adapter = await getAdapter(dataset.providerId)
    const datasetConfig = toDatasetConfig(dataset)
    const promptBuilder = new PromptBuilder(datasetConfig)
    const engine = new GenerationEngine(datasetConfig, adapter, promptBuilder, {
      concurrency: dataset.concurrency,
    })

    registerEngine(dataset.id, engine)
    await updateDataset(dataset.id, { status: 'generating' })

    void engine
      .start(job.id, dataset.targetSize, startFrom)
      .then(async () => {
        const finalJob = await getJob(job.id)
        if (!finalJob) {
          return
        }

        if (finalJob.status === 'complete') {
          await updateDataset(dataset.id, { status: 'complete' })
        } else if (finalJob.status === 'paused') {
          await updateDataset(dataset.id, { status: 'locked' })
        }
      })
      .catch(async () => {
        await updateDataset(dataset.id, { status: 'locked' })
      })
      .finally(() => {
        unregisterEngine(dataset.id)
      })

    return NextResponse.json({ jobId: job.id, status: 'running' })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to start generation'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
