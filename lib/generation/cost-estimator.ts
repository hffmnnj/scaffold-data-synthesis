import type { DatasetConfig } from '@/lib/types/dataset'

import type { ProviderAdapter } from './adapter-interface'
import { PromptBuilder } from './prompt-builder'
import { getAnthropicPricing, getOpenAIPricing } from './pricing'

export interface CostEstimate {
  estimatedTotalUsd: number
  estimatedTokensPerExample: number
  currency: string
  isFree: boolean
  breakdown: {
    inputTokens: number
    outputTokens: number
    pricePerMTokenInput: number
    pricePerMTokenOutput: number
  }
}

function estimateTokens(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words * 1.3))
}

function estimateOutputTokensByTask(taskType: DatasetConfig['taskType']): number {
  switch (taskType) {
    case 'classification':
      return 80
    case 'summarization':
      return 180
    case 'code-generation':
      return 220
    case 'conversation':
      return 160
    case 'custom':
      return 180
    case 'qa':
    default:
      return 130
  }
}

function resolvePricing(
  adapterName: string,
  model: string,
): { input: number; output: number } {
  if (adapterName === 'anthropic') {
    const pricing = getAnthropicPricing(model)
    return { input: pricing.inputPerMTokenUsd, output: pricing.outputPerMTokenUsd }
  }

  if (adapterName === 'openai') {
    const pricing = getOpenAIPricing(model)
    return { input: pricing.inputPerMTokenUsd, output: pricing.outputPerMTokenUsd }
  }

  return { input: 0, output: 0 }
}

export async function estimateCost(
  dataset: DatasetConfig,
  adapter: ProviderAdapter,
): Promise<CostEstimate> {
  const promptBuilder = new PromptBuilder(dataset)
  const preview = promptBuilder.previewPrompt()
  const promptTokens = estimateTokens(`${preview.system}\n${preview.user}`)
  const outputTokens = estimateOutputTokensByTask(dataset.taskType)
  const estimatedTokensPerExample = promptTokens + outputTokens
  const totalTokens = estimatedTokensPerExample * dataset.targetSize

  const isFree = adapter.getName() === 'local-llm'
  const estimatedTotalUsd = isFree
    ? 0
    : adapter.estimateCost(totalTokens, dataset.modelId)

  const pricing = resolvePricing(adapter.getName(), dataset.modelId)

  return {
    estimatedTotalUsd,
    estimatedTokensPerExample,
    currency: 'USD',
    isFree,
    breakdown: {
      inputTokens: promptTokens,
      outputTokens,
      pricePerMTokenInput: pricing.input,
      pricePerMTokenOutput: pricing.output,
    },
  }
}
