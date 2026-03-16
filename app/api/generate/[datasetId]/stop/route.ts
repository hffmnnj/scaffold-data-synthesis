import { NextResponse } from 'next/server'

import { getDataset, updateDataset } from '@/lib/db/datasets'
import { getActiveJobForDataset, updateJobStatus } from '@/lib/db/jobs'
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

    const engine = getEngine(dataset.id)
    if (!engine) {
      return NextResponse.json(
        { error: 'No active generation engine found for this dataset' },
        { status: 404 },
      )
    }

    await engine.stop()
    unregisterEngine(dataset.id)
    await updateDataset(dataset.id, { status: 'locked' })

    const activeJob = await getActiveJobForDataset(dataset.id)
    if (activeJob) {
      await updateJobStatus(activeJob.id, 'paused')
    }

    return NextResponse.json({ status: 'paused' })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to stop generation'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
