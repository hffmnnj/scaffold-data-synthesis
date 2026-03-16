import { NextResponse } from 'next/server'

import { getDataset } from '@/lib/db/datasets'
import { getExample, deleteExample } from '@/lib/db/examples'

interface RouteContext {
  params: { id: string; exampleId: string }
}

export async function GET(
  _request: Request,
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

    const example = await getExample(params.exampleId)

    if (!example || example.datasetId !== params.id) {
      return NextResponse.json(
        { error: 'Example not found' },
        { status: 404 },
      )
    }

    return NextResponse.json({ example })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to fetch example'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(
  _request: Request,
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

    const example = await getExample(params.exampleId)

    if (!example || example.datasetId !== params.id) {
      return NextResponse.json(
        { error: 'Example not found' },
        { status: 404 },
      )
    }

    await deleteExample(params.exampleId)

    return new Response(null, { status: 204 })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to delete example'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
