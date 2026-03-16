import { NextResponse } from 'next/server'

import { getDataset } from '@/lib/db/datasets'
import { listExamples } from '@/lib/db/examples'
import type { ExampleStatus } from '@/lib/db/examples'

interface RouteContext {
  params: { id: string }
}

const VALID_STATUSES: ExampleStatus[] = ['valid', 'invalid', 'duplicate']

export async function GET(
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

    const url = new URL(request.url)
    const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10) || 1)
    const limit = Math.max(1, Math.min(100, parseInt(url.searchParams.get('limit') ?? '50', 10) || 50))
    const statusParam = url.searchParams.get('status')

    const status =
      statusParam && VALID_STATUSES.includes(statusParam as ExampleStatus)
        ? (statusParam as ExampleStatus)
        : undefined

    const result = await listExamples(params.id, page, limit, status)

    return NextResponse.json({
      examples: result.examples,
      total: result.total,
      page: result.page,
      totalPages: result.totalPages,
    })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to list examples'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
