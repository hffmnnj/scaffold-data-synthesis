import { getAllExampleOutputs } from '@/lib/db/examples'

const SAMPLING_THRESHOLD = 5000
const SAMPLING_LIMIT = 2000

/**
 * Compute Levenshtein distance between two strings.
 * Used for short texts where character-level comparison is meaningful.
 */
function levenshteinDistance(a: string, b: string): number {
  const m = a.length
  const n = b.length

  if (m === 0) return n
  if (n === 0) return m

  // Use two-row optimization to reduce memory from O(m*n) to O(n)
  let prev = new Array<number>(n + 1)
  let curr = new Array<number>(n + 1)

  for (let j = 0; j <= n; j++) {
    prev[j] = j
  }

  for (let i = 1; i <= m; i++) {
    curr[0] = i
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(
        prev[j] + 1,       // deletion
        curr[j - 1] + 1,   // insertion
        prev[j - 1] + cost, // substitution
      )
    }
    ;[prev, curr] = [curr, prev]
  }

  return prev[n]
}

/**
 * Tokenize text into lowercase words for Jaccard similarity.
 */
function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter((token) => token.length > 0),
  )
}

/**
 * Compute Jaccard similarity between two token sets.
 * Returns 0.0–1.0 where 1.0 means identical token sets.
 */
function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1.0
  if (a.size === 0 || b.size === 0) return 0.0

  let intersection = 0
  const smaller = a.size <= b.size ? a : b
  const larger = a.size <= b.size ? b : a

  smaller.forEach((token) => {
    if (larger.has(token)) {
      intersection++
    }
  })

  const union = a.size + b.size - intersection
  return union === 0 ? 0 : intersection / union
}

/**
 * Calculate similarity between two texts.
 * Uses Levenshtein for short texts (< 200 chars) and Jaccard for longer texts.
 * Returns 0.0–1.0 where 1.0 means identical.
 */
export function calculateSimilarity(a: string, b: string): number {
  const trimA = a.trim()
  const trimB = b.trim()

  if (trimA === trimB) return 1.0
  if (trimA.length === 0 || trimB.length === 0) return 0.0

  // For short texts, use normalized Levenshtein distance
  if (trimA.length < 200 && trimB.length < 200) {
    const maxLen = Math.max(trimA.length, trimB.length)
    const distance = levenshteinDistance(trimA, trimB)
    return 1 - distance / maxLen
  }

  // For longer texts, use Jaccard similarity on token overlap
  const tokensA = tokenize(trimA)
  const tokensB = tokenize(trimB)
  return jaccardSimilarity(tokensA, tokensB)
}

export interface DuplicatePair {
  id: string
  duplicateOf: string
  similarity: number
}

/**
 * Find duplicate examples in a dataset by comparing output fields pairwise.
 * For datasets > 5000 examples, uses sampling (first 2000) to keep runtime manageable.
 */
export async function findDuplicates(
  datasetId: string,
  threshold: number = 0.9,
): Promise<DuplicatePair[]> {
  const safeThreshold = Math.max(0, Math.min(1, threshold))

  const exampleCount = await getAllExampleOutputs(datasetId).then((e) => e.length)
  const shouldSample = exampleCount > SAMPLING_THRESHOLD
  const examples = await getAllExampleOutputs(
    datasetId,
    shouldSample ? SAMPLING_LIMIT : undefined,
  )

  const duplicates: DuplicatePair[] = []
  const markedAsDuplicate = new Set<string>()

  for (let i = 0; i < examples.length; i++) {
    // Skip if this example is already marked as a duplicate
    if (markedAsDuplicate.has(examples[i].id)) continue

    for (let j = i + 1; j < examples.length; j++) {
      // Skip if the candidate is already marked as a duplicate
      if (markedAsDuplicate.has(examples[j].id)) continue

      const similarity = calculateSimilarity(examples[i].output, examples[j].output)

      if (similarity >= safeThreshold) {
        duplicates.push({
          id: examples[j].id,
          duplicateOf: examples[i].id,
          similarity,
        })
        markedAsDuplicate.add(examples[j].id)
      }
    }
  }

  return duplicates
}
