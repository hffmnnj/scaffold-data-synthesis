import { parseOutput } from '@/lib/generation/output-parser'

describe('parseOutput', () => {
  it('parses direct JSON output', () => {
    const parsed = parseOutput(
      '{"instruction":"Classify sentiment","input":"I love it","output":"positive response with enough detail"}',
    )

    expect(parsed).toEqual({
      instruction: 'Classify sentiment',
      input: 'I love it',
      output: 'positive response with enough detail',
    })
  })

  it('parses JSON output wrapped in markdown fences', () => {
    const parsed = parseOutput(
      '```json\n{"instruction":"A","input":"B","output":"Long output value here"}\n```',
    )

    expect(parsed?.instruction).toBe('A')
    expect(parsed?.output).toBe('Long output value here')
  })

  it('parses labeled text fallback', () => {
    const parsed = parseOutput(
      'Instruction: write a summary\nInput: some source\nOutput: this is a longer answer that should be parsed',
    )

    expect(parsed).toEqual({
      instruction: 'write a summary',
      input: 'some source',
      output: 'this is a longer answer that should be parsed',
    })
  })

  it('returns null for unstructured output', () => {
    expect(parseOutput('plain text with no structure')).toBeNull()
  })
})
