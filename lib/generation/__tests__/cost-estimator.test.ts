import type { DatasetConfig } from '@/lib/types/dataset'

import type { ProviderAdapter } from '@/lib/generation/adapter-interface'
import { estimateCost } from '@/lib/generation/cost-estimator'

function makeDataset(overrides?: Partial<DatasetConfig>): DatasetConfig {
  return {
    id: 'dataset-1',
    name: 'Dataset',
    domain: 'legal contract summarization',
    taskType: 'summarization',
    format: 'jsonl',
    targetSize: 200,
    status: 'locked',
    providerId: 'provider-1',
    modelId: 'gpt-4o-mini',
    concurrency: 3,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

describe('estimateCost', () => {
  it('returns free estimate for local adapters', async () => {
    const adapter: ProviderAdapter = {
      getName: () => 'local-llm',
      estimateCost: () => 0,
      generate: jest.fn(),
    }

    const estimate = await estimateCost(makeDataset(), adapter)
    expect(estimate.isFree).toBe(true)
    expect(estimate.estimatedTotalUsd).toBe(0)
  })

  it('returns paid estimate for cloud adapters', async () => {
    const adapter: ProviderAdapter = {
      getName: () => 'openai',
      estimateCost: (tokenCount: number) => tokenCount * 0.000001,
      generate: jest.fn(),
    }

    const estimate = await estimateCost(makeDataset(), adapter)
    expect(estimate.isFree).toBe(false)
    expect(estimate.estimatedTotalUsd).toBeGreaterThan(0)
    expect(estimate.breakdown.pricePerMTokenInput).toBeGreaterThan(0)
  })
})
