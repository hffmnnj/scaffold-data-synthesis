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
  page: number
  totalPages: number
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
  status?: ExampleStatus,
): Promise<PaginatedExamples> => {
  await enableWalMode()

  const safePage = Math.max(1, page)
  const safeLimit = Math.max(1, Math.min(100, limit))
  const skip = (safePage - 1) * safeLimit

  const where = {
    datasetId,
    ...(status ? { status } : {}),
  }

  const [examples, total] = await prisma.$transaction([
    prisma.example.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: safeLimit,
    }),
    prisma.example.count({ where }),
  ])

  const totalPages = Math.ceil(total / safeLimit)

  return { examples, total, page: safePage, totalPages }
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

export const getExample = async (id: string): Promise<Example | null> => {
  await enableWalMode()
  return prisma.example.findUnique({ where: { id } })
}

export const updateExample = async (
  id: string,
  data: { input: string; output: string; status: ExampleStatus; metadata?: string },
): Promise<Example> => {
  await enableWalMode()
  return prisma.example.update({ where: { id }, data })
}

export const batchDeleteExamples = async (ids: string[]): Promise<number> => {
  await enableWalMode()

  if (ids.length === 0) {
    return 0
  }

  const result = await prisma.example.deleteMany({
    where: { id: { in: ids } },
  })

  return result.count
}

export const getAllExampleOutputs = async (
  datasetId: string,
  limit?: number,
): Promise<{ id: string; output: string }[]> => {
  await enableWalMode()

  return prisma.example.findMany({
    where: { datasetId, status: { not: 'duplicate' } },
    select: { id: true, output: true },
    orderBy: { createdAt: 'asc' },
    ...(limit ? { take: limit } : {}),
  })
}

export const batchUpdateExampleStatus = async (
  ids: string[],
  status: ExampleStatus,
): Promise<number> => {
  await enableWalMode()

  if (ids.length === 0) {
    return 0
  }

  const result = await prisma.example.updateMany({
    where: { id: { in: ids } },
    data: { status },
  })

  return result.count
}
