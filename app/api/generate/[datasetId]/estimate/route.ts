import { NextResponse } from 'next/server'

import { getDataset } from '@/lib/db/datasets'
import { getAdapter } from '@/lib/generation/adapter-factory'
import { estimateCost } from '@/lib/generation/cost-estimator'
import { toDatasetConfig } from '@/lib/generation/dataset-config'

interface RouteContext {
  params: {
    datasetId: string
  }
}

export async function GET(
  _request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const dataset = await getDataset(params.datasetId)
    if (!dataset) {
      return NextResponse.json({ error: 'Dataset not found' }, { status: 404 })
    }

    const adapter = await getAdapter(dataset.providerId)
    const estimate = await estimateCost(toDatasetConfig(dataset), adapter)

    return NextResponse.json({ estimate })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to estimate generation cost'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
