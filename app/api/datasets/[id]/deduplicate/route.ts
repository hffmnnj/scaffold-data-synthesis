import { NextResponse } from 'next/server'

import { getDataset } from '@/lib/db/datasets'
import { batchUpdateExampleStatus } from '@/lib/db/examples'
import { findDuplicates } from '@/lib/generation/deduplication'

interface RouteContext {
  params: { id: string }
}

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

    let threshold = 0.9

    try {
      const body = (await request.json()) as { threshold?: unknown }
      if (typeof body.threshold === 'number') {
        threshold = Math.max(0, Math.min(1, body.threshold))
      }
    } catch {
      // Body is optional; use default threshold
    }

    const duplicates = await findDuplicates(params.id, threshold)

    // Mark identified duplicates
    if (duplicates.length > 0) {
      const duplicateIds = duplicates.map((d) => d.id)
      await batchUpdateExampleStatus(duplicateIds, 'duplicate')
    }

    return NextResponse.json({
      duplicatesFound: duplicates.length,
      threshold,
      duplicates: duplicates.map((d) => ({
        id: d.id,
        duplicateOf: d.duplicateOf,
        similarity: Math.round(d.similarity * 1000) / 1000,
      })),
    })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to run deduplication'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
