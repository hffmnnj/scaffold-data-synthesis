import type { GenerationJob } from '@prisma/client'

import { enableWalMode, prisma } from './client'

export type JobStatus = 'pending' | 'running' | 'paused' | 'complete' | 'failed'

export interface JobCheckpoint {
  completedCount: number
  lastPromptIndex: number
  savedAt: string
}

export const createJob = async (
  datasetId: string,
  totalTarget: number,
): Promise<GenerationJob> => {
  await enableWalMode()

  return prisma.generationJob.create({
    data: {
      datasetId,
      totalTarget,
      status: 'pending',
      progress: 0,
    },
  })
}

export const getJob = async (id: string): Promise<GenerationJob | null> => {
  await enableWalMode()
  return prisma.generationJob.findUnique({ where: { id } })
}

export const getActiveJobForDataset = async (
  datasetId: string,
): Promise<GenerationJob | null> => {
  await enableWalMode()

  return prisma.generationJob.findFirst({
    where: {
      datasetId,
      status: {
        in: ['pending', 'running', 'paused'],
      },
    },
    orderBy: { createdAt: 'desc' },
  })
}

export const listJobs = async (datasetId?: string): Promise<GenerationJob[]> => {
  await enableWalMode()

  return prisma.generationJob.findMany({
    where: datasetId ? { datasetId } : undefined,
    orderBy: { createdAt: 'desc' },
  })
}

export const updateJobProgress = async (
  id: string,
  progress: number,
): Promise<void> => {
  await enableWalMode()

  await prisma.generationJob.update({
    where: { id },
    data: { progress },
  })
}

export const updateJobStatus = async (
  id: string,
  status: JobStatus,
  errorMessage?: string,
): Promise<void> => {
  await enableWalMode()

  await prisma.generationJob.update({
    where: { id },
    data: {
      status,
      errorMessage: errorMessage ?? null,
      startedAt: status === 'running' ? new Date() : undefined,
      completedAt:
        status === 'complete' || status === 'failed' ? new Date() : undefined,
    },
  })
}

export const saveJobCheckpoint = async (
  id: string,
  checkpoint: JobCheckpoint,
): Promise<void> => {
  await enableWalMode()

  await prisma.generationJob.update({
    where: { id },
    data: {
      checkpoint: JSON.stringify(checkpoint),
    },
  })
}

export const clearJobCheckpoint = async (id: string): Promise<void> => {
  await enableWalMode()

  await prisma.generationJob.update({
    where: { id },
    data: {
      checkpoint: null,
    },
  })
}
