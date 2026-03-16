import { validateOutput } from '@/lib/generation/output-validator'

describe('validateOutput', () => {
  it('accepts valid output shape and content', () => {
    const result = validateOutput({
      instruction: 'Answer the question',
      input: 'What is WAL mode?',
      output: 'WAL mode is SQLite write-ahead logging for improved concurrency.',
    })

    expect(result).toEqual({ valid: true })
  })

  it('rejects refusal-style outputs', () => {
    const result = validateOutput({
      instruction: 'Explain topic',
      input: 'topic',
      output: "I'm sorry, I cannot help with that request.",
    })

    expect(result.valid).toBe(false)
    expect(result.reason).toContain('refusal')
  })

  it('rejects too-short output', () => {
    const result = validateOutput({
      instruction: 'Summarize',
      input: 'source',
      output: 'Too short',
    })

    expect(result.valid).toBe(false)
    expect(result.reason).toContain('short')
  })
})
