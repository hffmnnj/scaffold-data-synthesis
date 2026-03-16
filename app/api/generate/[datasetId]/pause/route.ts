import { NextResponse } from 'next/server'

import { getDataset, updateDataset } from '@/lib/db/datasets'
import { getActiveJobForDataset, getJob, updateJobStatus } from '@/lib/db/jobs'
import { loadCheckpoint, saveCheckpoint } from '@/lib/generation/checkpoint'
import { getEngine, unregisterEngine } from '@/lib/generation/job-registry'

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

    const activeJob = await getActiveJobForDataset(dataset.id)
    if (!activeJob) {
      return NextResponse.json({ error: 'No active job found' }, { status: 404 })
    }

    const engine = getEngine(dataset.id)
    if (engine) {
      await engine.stop()
      unregisterEngine(dataset.id)
    }

    const latestJob = await getJob(activeJob.id)
    if (!latestJob) {
      return NextResponse.json({ error: 'Generation job not found' }, { status: 404 })
    }

    if (latestJob.status === 'complete') {
      return NextResponse.json(
        { error: 'Cannot pause a completed job' },
        { status: 409 },
      )
    }

    const checkpoint = {
      completedCount: latestJob.progress,
      lastPromptIndex: latestJob.progress,
      savedAt: new Date(),
    }

    await saveCheckpoint(latestJob.id, checkpoint)
    await updateJobStatus(latestJob.id, 'paused')
    await updateDataset(dataset.id, { status: 'locked' })

    const persisted = await loadCheckpoint(latestJob.id)

    return NextResponse.json({
      status: 'paused',
      checkpoint: {
        completedCount:
          persisted?.completedCount ?? checkpoint.completedCount,
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to pause job'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
