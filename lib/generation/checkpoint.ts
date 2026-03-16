import {
  clearJobCheckpoint,
  getJob,
  saveJobCheckpoint,
} from '@/lib/db/jobs'
import type { JobCheckpoint } from '@/lib/types/generation'

function isCheckpointShape(value: unknown): value is {
  completedCount: number
  lastPromptIndex: number
  savedAt: string
} {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as {
    completedCount?: unknown
    lastPromptIndex?: unknown
    savedAt?: unknown
  }

  return (
    typeof candidate.completedCount === 'number' &&
    typeof candidate.lastPromptIndex === 'number' &&
    typeof candidate.savedAt === 'string'
  )
}

export async function saveCheckpoint(
  jobId: string,
  checkpoint: JobCheckpoint,
): Promise<void> {
  await saveJobCheckpoint(jobId, {
    completedCount: checkpoint.completedCount,
    lastPromptIndex: checkpoint.lastPromptIndex,
    savedAt: checkpoint.savedAt.toISOString(),
  })
}

export async function loadCheckpoint(jobId: string): Promise<JobCheckpoint | null> {
  const job = await getJob(jobId)
  if (!job?.checkpoint) {
    return null
  }

  try {
    const parsed = JSON.parse(job.checkpoint) as unknown
    if (!isCheckpointShape(parsed)) {
      return null
    }

    const savedAt = new Date(parsed.savedAt)
    if (Number.isNaN(savedAt.getTime())) {
      return null
    }

    return {
      completedCount: parsed.completedCount,
      lastPromptIndex: parsed.lastPromptIndex,
      savedAt,
    }
  } catch {
    return null
  }
}

export async function clearCheckpoint(jobId: string): Promise<void> {
  await clearJobCheckpoint(jobId)
}
