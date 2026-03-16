import type { Example } from '@prisma/client'

import { enableWalMode, prisma } from './client'

export type ExampleStatus = 'valid' | 'invalid' | 'duplicate'

export interface CreateExampleInput {
  jobId: string
  datasetId: string
  input: string
  output: string
  status?: ExampleStatus
  tokensUsed?: number
  costUsd?: number
  metadata?: string
}

export interface PaginatedExamples {
  examples: Example[]
  total: number
}

export const createExample = async (
  data: CreateExampleInput,
): Promise<Example> => {
  await enableWalMode()

  return prisma.example.create({
    data: {
      jobId: data.jobId,
      datasetId: data.datasetId,
      input: data.input,
      output: data.output,
      status: data.status ?? 'valid',
      tokensUsed: data.tokensUsed,
      costUsd: data.costUsd,
      metadata: data.metadata,
    },
  })
}

export const batchCreateExamples = async (
  examples: CreateExampleInput[],
): Promise<number> => {
  await enableWalMode()

  if (examples.length === 0) {
    return 0
  }

  const result = await prisma.example.createMany({
    data: examples.map((example) => ({
      jobId: example.jobId,
      datasetId: example.datasetId,
      input: example.input,
      output: example.output,
      status: example.status ?? 'valid',
      tokensUsed: example.tokensUsed,
      costUsd: example.costUsd,
      metadata: example.metadata,
    })),
  })

  return result.count
}

export const listExamples = async (
  datasetId: string,
  page: number,
  limit: number,
): Promise<PaginatedExamples> => {
  await enableWalMode()

  const safePage = Math.max(1, page)
  const safeLimit = Math.max(1, limit)
  const skip = (safePage - 1) * safeLimit

  const [examples, total] = await prisma.$transaction([
    prisma.example.findMany({
      where: { datasetId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: safeLimit,
    }),
    prisma.example.count({ where: { datasetId } }),
  ])

  return { examples, total }
}

export const getExampleCount = async (
  datasetId: string,
  status?: ExampleStatus,
): Promise<number> => {
  await enableWalMode()

  return prisma.example.count({
    where: {
      datasetId,
      status,
    },
  })
}

export const deleteExample = async (id: string): Promise<void> => {
  await enableWalMode()
  await prisma.example.delete({ where: { id } })
}

export const updateExampleStatus = async (
  id: string,
  status: ExampleStatus,
): Promise<void> => {
  await enableWalMode()
  await prisma.example.update({ where: { id }, data: { status } })
}
