export interface ParsedOutput {
  instruction: string
  input: string
  output: string
}

function normalizeCandidate(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function parseJsonObject(rawText: string): ParsedOutput | null {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>
    const instruction = normalizeCandidate(parsed.instruction)
    const input = normalizeCandidate(parsed.input)
    const output = normalizeCandidate(parsed.output)

    if (!instruction || !output) {
      return null
    }

    return { instruction, input, output }
  } catch {
    return null
  }
}

function stripJsonCodeFence(rawText: string): string {
  const fenced = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (!fenced) {
    return rawText
  }

  return fenced[1]?.trim() ?? rawText
}

function parseStructuredText(rawText: string): ParsedOutput | null {
  const instructionMatch = rawText.match(/instruction\s*[:=]\s*([\s\S]*?)(?:\n\s*input\s*[:=]|$)/i)
  const inputMatch = rawText.match(/input\s*[:=]\s*([\s\S]*?)(?:\n\s*output\s*[:=]|$)/i)
  const outputMatch = rawText.match(/output\s*[:=]\s*([\s\S]*)$/i)

  const instruction = instructionMatch?.[1]?.trim() ?? ''
  const input = inputMatch?.[1]?.trim() ?? ''
  const output = outputMatch?.[1]?.trim() ?? ''

  if (!instruction || !output) {
    return null
  }

  return { instruction, input, output }
}

export function parseOutput(rawText: string): ParsedOutput | null {
  const normalized = rawText.trim()
  if (!normalized) {
    return null
  }

  const directJson = parseJsonObject(normalized)
  if (directJson) {
    return directJson
  }

  const defencedJson = parseJsonObject(stripJsonCodeFence(normalized))
  if (defencedJson) {
    return defencedJson
  }

  return parseStructuredText(normalized)
}
