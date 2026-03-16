import type { Dataset } from '@prisma/client'

import { enableWalMode, prisma } from './client'

export type DatasetStatus = 'draft' | 'locked' | 'generating' | 'complete'
export type DatasetTaskType =
  | 'classification'
  | 'qa'
  | 'summarization'
  | 'code-generation'
  | 'conversation'
  | 'custom'
export type DatasetFormat = 'jsonl' | 'alpaca' | 'sharegpt' | 'csv' | 'text'

export interface CreateDatasetInput {
  name: string
  domain: string
  taskType: DatasetTaskType
  format: DatasetFormat
  targetSize: number
  providerId: string
  modelId: string
  systemPrompt?: string
  maxTokensPerExample?: number
  maxCostUsd?: number
  concurrency?: number
}

export type UpdateDatasetInput = Partial<{
  name: string
  domain: string
  taskType: DatasetTaskType
  format: DatasetFormat
  targetSize: number
  status: DatasetStatus
  providerId: string
  modelId: string
  systemPrompt: string | null
  maxTokensPerExample: number | null
  maxCostUsd: number | null
  concurrency: number
}>

export const createDataset = async (
  data: CreateDatasetInput,
): Promise<Dataset> => {
  await enableWalMode()

  return prisma.dataset.create({
    data: {
      name: data.name,
      domain: data.domain,
      taskType: data.taskType,
      format: data.format,
      targetSize: data.targetSize,
      providerId: data.providerId,
      modelId: data.modelId,
      systemPrompt: data.systemPrompt,
      maxTokensPerExample: data.maxTokensPerExample,
      maxCostUsd: data.maxCostUsd,
      concurrency: data.concurrency ?? 3,
    },
  })
}

export const getDataset = async (id: string): Promise<Dataset | null> => {
  await enableWalMode()
  return prisma.dataset.findUnique({ where: { id } })
}

export const listDatasets = async (filters?: {
  status?: DatasetStatus
}): Promise<Dataset[]> => {
  await enableWalMode()

  return prisma.dataset.findMany({
    where: filters?.status ? { status: filters.status } : undefined,
    orderBy: { createdAt: 'desc' },
  })
}

export const updateDataset = async (
  id: string,
  data: UpdateDatasetInput,
): Promise<Dataset> => {
  await enableWalMode()
  return prisma.dataset.update({ where: { id }, data })
}

export const lockDataset = async (id: string): Promise<Dataset> => {
  await enableWalMode()
  return prisma.dataset.update({ where: { id }, data: { status: 'locked' } })
}

export const unlockDataset = async (id: string): Promise<Dataset> => {
  await enableWalMode()
  return prisma.dataset.update({ where: { id }, data: { status: 'draft' } })
}

export const deleteDataset = async (id: string): Promise<void> => {
  await enableWalMode()
  await prisma.dataset.delete({ where: { id } })
}
