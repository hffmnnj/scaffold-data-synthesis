import type { DatasetConfig } from '@/lib/types/dataset'

import { PromptBuilder } from '@/lib/generation/prompt-builder'

function makeDataset(taskType: DatasetConfig['taskType']): DatasetConfig {
  return {
    id: 'dataset-1',
    name: 'test',
    domain: 'customer support for ecommerce refunds',
    taskType,
    format: 'jsonl',
    targetSize: 100,
    status: 'locked',
    providerId: 'provider-1',
    modelId: 'gpt-4o-mini',
    concurrency: 3,
    createdAt: new Date(),
    updatedAt: new Date(),
  }
}

describe('PromptBuilder', () => {
  it('builds system prompt for each task type', () => {
    const taskTypes: DatasetConfig['taskType'][] = [
      'classification',
      'qa',
      'summarization',
      'code-generation',
      'conversation',
      'custom',
    ]

    for (const taskType of taskTypes) {
      const builder = new PromptBuilder(makeDataset(taskType))
      const systemPrompt = builder.buildSystemPrompt()

      expect(systemPrompt).toContain('Domain:')
      expect(systemPrompt).toContain('Return ONLY valid JSON')
      expect(systemPrompt).toContain(taskType)
    }
  })

  it('varies user prompts across indices for diversity', () => {
    const builder = new PromptBuilder(makeDataset('qa'))

    const p0 = builder.buildUserPrompt(0)
    const p1 = builder.buildUserPrompt(1)
    const p2 = builder.buildUserPrompt(2)

    expect(p0).not.toEqual(p1)
    expect(p1).not.toEqual(p2)
    expect(p0).toContain('Perspective:')
  })

  it('includes strict JSON output instruction', () => {
    const builder = new PromptBuilder(makeDataset('classification'))
    const systemPrompt = builder.buildSystemPrompt()

    expect(systemPrompt).toContain(
      '{ "instruction": "...", "input": "...", "output": "..." }',
    )
  })
})
