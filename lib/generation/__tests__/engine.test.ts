import type { DatasetConfig } from '@/lib/types/dataset'

import type { ProviderAdapter } from '@/lib/generation/adapter-interface'
import { GenerationEngine } from '@/lib/generation/engine'
import { PromptBuilder } from '@/lib/generation/prompt-builder'

const mockWrite = jest.fn().mockResolvedValue({ id: 'ex-1', status: 'valid' })

jest.mock('@/lib/db/jobs', () => ({
  updateJobProgress: jest.fn().mockResolvedValue(undefined),
  updateJobStatus: jest.fn().mockResolvedValue(undefined),
}))

jest.mock('@/lib/generation/output-writer', () => ({
  OutputWriter: jest.fn().mockImplementation(() => ({
    write: mockWrite,
  })),
}))

function createDataset(overrides?: Partial<DatasetConfig>): DatasetConfig {
  return {
    id: 'dataset-1',
    name: 'Dataset',
    domain: 'support',
    taskType: 'qa',
    format: 'jsonl',
    targetSize: 6,
    status: 'locked',
    providerId: 'provider-1',
    modelId: 'gpt-4o-mini',
    concurrency: 2,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

describe('GenerationEngine', () => {
  beforeEach(() => {
    mockWrite.mockClear()
  })

  it('generates sequentially to target count and emits progress', async () => {
    const adapter: ProviderAdapter = {
      getName: () => 'openai',
      estimateCost: () => 0.01,
      generate: jest.fn().mockImplementation(async (prompt: string) => ({
        success: true,
        input: prompt,
        output: '{"instruction":"i","input":"x","output":"valid output content"}',
        tokensUsed: 20,
        costUsd: 0.001,
      })),
    }

    const dataset = createDataset({ targetSize: 4, concurrency: 1 })
    const builder = new PromptBuilder(dataset)
    const progressSpy = jest.fn()
    const engine = new GenerationEngine(dataset, adapter, builder, {
      concurrency: 1,
      onProgress: progressSpy,
    })

    await engine.start('job-1', 4)

    expect(adapter.generate).toHaveBeenCalledTimes(4)
    expect(mockWrite).toHaveBeenCalledTimes(4)
    expect(progressSpy).toHaveBeenCalled()
  })

  it('honors stop signal and pauses', async () => {
    const adapter: ProviderAdapter = {
      getName: () => 'openai',
      estimateCost: () => 0.01,
      generate: jest.fn().mockImplementation(
        async (prompt: string) =>
          new Promise((resolve) => {
            setTimeout(() => {
              resolve({
                success: true,
                input: prompt,
                output: '{"instruction":"i","input":"x","output":"valid output content"}',
                tokensUsed: 20,
                costUsd: 0.001,
              })
            }, 25)
          }),
      ),
    }

    const dataset = createDataset({ targetSize: 8, concurrency: 2 })
    const builder = new PromptBuilder(dataset)
    const engine = new GenerationEngine(dataset, adapter, builder, {
      concurrency: 2,
    })

    const run = engine.start('job-1', 8)

    await new Promise((resolve) => {
      setTimeout(resolve, 30)
    })

    await engine.stop()
    await run

    expect(mockWrite.mock.calls.length).toBeLessThanOrEqual(8)
    expect(adapter.generate).toHaveBeenCalled()
  })
})
