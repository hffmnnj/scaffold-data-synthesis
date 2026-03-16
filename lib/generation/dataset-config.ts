import type { Dataset as PrismaDataset } from '@prisma/client'

import type { DatasetConfig } from '@/lib/types/dataset'

export function toDatasetConfig(dataset: PrismaDataset): DatasetConfig {
  return {
    id: dataset.id,
    name: dataset.name,
    domain: dataset.domain,
    taskType: dataset.taskType as DatasetConfig['taskType'],
    format: dataset.format as DatasetConfig['format'],
    targetSize: dataset.targetSize,
    status: dataset.status as DatasetConfig['status'],
    providerId: dataset.providerId,
    modelId: dataset.modelId,
    systemPrompt: dataset.systemPrompt ?? undefined,
    maxTokensPerExample: dataset.maxTokensPerExample ?? undefined,
    maxCostUsd: dataset.maxCostUsd ?? undefined,
    concurrency: dataset.concurrency,
    createdAt: dataset.createdAt,
    updatedAt: dataset.updatedAt,
  }
}
