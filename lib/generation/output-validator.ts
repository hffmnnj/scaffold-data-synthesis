import type { ParsedOutput } from './output-parser'

const REFUSAL_PATTERNS = [
  'i cannot',
  "i can't",
  'i am sorry',
  "i'm sorry",
  'cannot comply',
  'unable to assist',
]

export function validateOutput(
  parsed: ParsedOutput,
): { valid: boolean; reason?: string } {
  if (!parsed.instruction.trim()) {
    return { valid: false, reason: 'Missing instruction' }
  }

  if (!parsed.output.trim()) {
    return { valid: false, reason: 'Missing output' }
  }

  const lowerOutput = parsed.output.toLowerCase()
  const isRefusal = REFUSAL_PATTERNS.some((pattern) => lowerOutput.includes(pattern))

  if (isRefusal) {
    return { valid: false, reason: 'Model refusal output detected' }
  }

  if (parsed.output.trim().length <= 20) {
    return { valid: false, reason: 'Output is too short' }
  }

  return { valid: true }
}
