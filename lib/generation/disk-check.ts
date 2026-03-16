import { statfs } from 'fs/promises'
import { resolve } from 'path'

export interface DiskSpaceInfo {
  availableBytes: number
  availableGb: number
  requiredBytes: number
  hasSufficientSpace: boolean
  warningLevel: 'ok' | 'low' | 'critical'
}

const LOW_THRESHOLD_BYTES = 500 * 1024 * 1024 // 500 MB
const CRITICAL_THRESHOLD_BYTES = 100 * 1024 * 1024 // 100 MB

/**
 * Checks available disk space on the data directory and estimates
 * whether there is enough room for the planned generation.
 *
 * @param estimatedExamples - Number of examples to generate
 * @param averageBytesPerExample - Average bytes per stored example (default 1000)
 */
export async function checkDiskSpace(
  estimatedExamples: number,
  averageBytesPerExample = 1000,
): Promise<DiskSpaceInfo> {
  const dataDir = resolve(process.cwd(), 'prisma')

  const stats = await statfs(dataDir)
  const availableBytes = stats.bavail * stats.bsize
  const availableGb = Number((availableBytes / (1024 * 1024 * 1024)).toFixed(2))

  // 2x headroom for indexes, WAL, and temporary files
  const requiredBytes = estimatedExamples * averageBytesPerExample * 2

  let warningLevel: DiskSpaceInfo['warningLevel'] = 'ok'
  if (availableBytes < CRITICAL_THRESHOLD_BYTES) {
    warningLevel = 'critical'
  } else if (availableBytes < LOW_THRESHOLD_BYTES) {
    warningLevel = 'low'
  }

  return {
    availableBytes,
    availableGb,
    requiredBytes,
    hasSufficientSpace: availableBytes >= requiredBytes,
    warningLevel,
  }
}
