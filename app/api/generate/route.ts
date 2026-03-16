import { NextResponse } from 'next/server'

import { enableWalMode, prisma } from '@/lib/db/client'

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url)
    const datasetId = url.searchParams.get('datasetId')

    await enableWalMode()

    const jobs = await prisma.generationJob.findMany({
      where: datasetId ? { datasetId } : undefined,
      include: {
        dataset: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ jobs })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to list jobs'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url)
    const jobId = url.searchParams.get('jobId')

    if (!jobId) {
      return NextResponse.json(
        { error: 'jobId query parameter is required' },
        { status: 400 },
      )
    }

    await enableWalMode()
    await prisma.generationJob.delete({ where: { id: jobId } })

    return NextResponse.json({ status: 'deleted' })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to delete job'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
