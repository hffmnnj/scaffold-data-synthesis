import { getTokenStorage } from '@/lib/storage/storage-factory'

import type {
  GenerateOptions,
  GenerationResult,
  ProviderAdapter,
} from '../adapter-interface'
import { estimateBidirectionalCost, getAnthropicPricing } from '../pricing'
import {
  NonRetryableError,
  RetryableError,
  isNonRetryableStatus,
  isRetryableStatus,
} from '../retry'

interface AnthropicResponse {
  content?: Array<{
    text?: string
  }>
  usage?: {
    input_tokens?: number
    output_tokens?: number
  }
}

function parseRetryAfterMs(retryAfterHeader: string | null): number | undefined {
  if (!retryAfterHeader) {
    return undefined
  }

  const asNumber = Number(retryAfterHeader)
  if (!Number.isNaN(asNumber) && asNumber >= 0) {
    return Math.ceil(asNumber * 1000)
  }

  const asDate = Date.parse(retryAfterHeader)
  if (!Number.isNaN(asDate)) {
    const deltaMs = asDate - Date.now()
    return deltaMs > 0 ? deltaMs : undefined
  }

  return undefined
}

export class AnthropicAdapter implements ProviderAdapter {
  private readonly baseUrl = 'https://api.anthropic.com'

  getName(): string {
    return 'anthropic'
  }

  estimateCost(tokenCount: number, model: string): number {
    const pricing = getAnthropicPricing(model)
    return estimateBidirectionalCost(tokenCount, pricing)
  }

  async generate(
    userPrompt: string,
    options: GenerateOptions,
  ): Promise<GenerationResult> {
    const tokenStorage = await getTokenStorage()
    const apiKey =
      (await tokenStorage.get('scaffold.providers.anthropic', 'api-key')) ??
      (await tokenStorage.get('scaffold.providers.anthropic', 'setup-token'))

    if (!apiKey) {
      throw new NonRetryableError('Anthropic credentials are not configured')
    }

    const response = await fetch(`${this.baseUrl}/v1/messages`, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: options.model,
        max_tokens: options.maxTokens ?? 512,
        temperature: options.temperature ?? 0.8,
        system: options.systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
      cache: 'no-store',
    })

    if (!response.ok) {
      const retryAfterMs = parseRetryAfterMs(response.headers.get('retry-after'))

      if (isNonRetryableStatus(response.status)) {
        throw new NonRetryableError(`Anthropic request failed (${response.status})`)
      }

      if (isRetryableStatus(response.status)) {
        throw new RetryableError(
          `Anthropic request failed (${response.status})`,
          retryAfterMs,
        )
      }

      throw new Error(`Anthropic request failed (${response.status})`)
    }

    const payload = (await response.json()) as AnthropicResponse
    const output = payload.content?.[0]?.text ?? ''
    const inputTokens = payload.usage?.input_tokens ?? 0
    const outputTokens = payload.usage?.output_tokens ?? 0
    const tokensUsed = inputTokens + outputTokens

    return {
      success: true,
      input: userPrompt,
      output,
      tokensUsed,
      costUsd: this.estimateCost(tokensUsed, options.model),
    }
  }
}
