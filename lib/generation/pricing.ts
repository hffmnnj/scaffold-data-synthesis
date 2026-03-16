export interface ModelPricing {
  inputPerMTokenUsd: number
  outputPerMTokenUsd: number
}

const ANTHROPIC_PRICING: Array<{ matcher: RegExp; pricing: ModelPricing }> = [
  {
    matcher: /haiku/i,
    pricing: { inputPerMTokenUsd: 0.25, outputPerMTokenUsd: 1.25 },
  },
  {
    matcher: /claude-3-5-sonnet|sonnet/i,
    pricing: { inputPerMTokenUsd: 3, outputPerMTokenUsd: 15 },
  },
]

const OPENAI_PRICING: Array<{ matcher: RegExp; pricing: ModelPricing }> = [
  {
    matcher: /^gpt-4o-mini/i,
    pricing: { inputPerMTokenUsd: 0.15, outputPerMTokenUsd: 0.6 },
  },
  {
    matcher: /^gpt-4o/i,
    pricing: { inputPerMTokenUsd: 5, outputPerMTokenUsd: 15 },
  },
  {
    matcher: /^o1/i,
    pricing: { inputPerMTokenUsd: 15, outputPerMTokenUsd: 60 },
  },
]

function resolvePricing(
  model: string,
  table: Array<{ matcher: RegExp; pricing: ModelPricing }>,
  fallback: ModelPricing,
): ModelPricing {
  for (const entry of table) {
    if (entry.matcher.test(model)) {
      return entry.pricing
    }
  }

  return fallback
}

export function getAnthropicPricing(model: string): ModelPricing {
  return resolvePricing(model, ANTHROPIC_PRICING, {
    inputPerMTokenUsd: 3,
    outputPerMTokenUsd: 15,
  })
}

export function getOpenAIPricing(model: string): ModelPricing {
  return resolvePricing(model, OPENAI_PRICING, {
    inputPerMTokenUsd: 5,
    outputPerMTokenUsd: 15,
  })
}

export function estimateBidirectionalCost(
  tokenCount: number,
  pricing: ModelPricing,
): number {
  const assumedInputTokens = tokenCount * 0.45
  const assumedOutputTokens = tokenCount * 0.55
  const inputCost = (assumedInputTokens / 1_000_000) * pricing.inputPerMTokenUsd
  const outputCost =
    (assumedOutputTokens / 1_000_000) * pricing.outputPerMTokenUsd

  return inputCost + outputCost
}
