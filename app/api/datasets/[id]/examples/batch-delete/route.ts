import { NextResponse } from 'next/server'

import { getDataset } from '@/lib/db/datasets'
import { batchDeleteExamples } from '@/lib/db/examples'

interface RouteContext {
  params: { id: string }
}

const MAX_BATCH_SIZE = 500

export async function POST(
  request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const dataset = await getDataset(params.id)

    if (!dataset) {
      return NextResponse.json(
        { error: 'Dataset not found' },
        { status: 404 },
      )
    }

    const body = (await request.json()) as { ids?: unknown }

    if (!Array.isArray(body.ids) || body.ids.length === 0) {
      return NextResponse.json(
        { error: 'At least one example ID is required' },
        { status: 400 },
      )
    }

    if (body.ids.length > MAX_BATCH_SIZE) {
      return NextResponse.json(
        { error: `Maximum ${MAX_BATCH_SIZE} examples per batch delete` },
        { status: 400 },
      )
    }

    const ids = body.ids.filter(
      (id: unknown): id is string => typeof id === 'string' && id.length > 0,
    )

    if (ids.length === 0) {
      return NextResponse.json(
        { error: 'No valid example IDs provided' },
        { status: 400 },
      )
    }

    const deleted = await batchDeleteExamples(ids)

    return NextResponse.json({ deleted })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to delete examples'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
