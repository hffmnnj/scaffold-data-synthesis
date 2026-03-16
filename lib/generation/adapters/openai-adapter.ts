import { getTokenStorage } from '@/lib/storage/storage-factory'

import type {
  GenerateOptions,
  GenerationResult,
  ProviderAdapter,
} from '../adapter-interface'
import { estimateBidirectionalCost, getOpenAIPricing } from '../pricing'
import {
  NonRetryableError,
  RetryableError,
  isNonRetryableStatus,
  isRetryableStatus,
} from '../retry'

interface OpenAIChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string
    }
  }>
  usage?: {
    prompt_tokens?: number
    completion_tokens?: number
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

  return undefined
}

export class OpenAIAdapter implements ProviderAdapter {
  private readonly baseUrl = 'https://api.openai.com'

  getName(): string {
    return 'openai'
  }

  estimateCost(tokenCount: number, model: string): number {
    const pricing = getOpenAIPricing(model)
    return estimateBidirectionalCost(tokenCount, pricing)
  }

  async generate(
    userPrompt: string,
    options: GenerateOptions,
  ): Promise<GenerationResult> {
    const tokenStorage = await getTokenStorage()
    const apiKey = await tokenStorage.get('scaffold.providers.openai', 'api-key')

    if (!apiKey) {
      throw new NonRetryableError('OpenAI API key is not configured')
    }

    const messages: Array<{ role: 'system' | 'user'; content: string }> = []

    if (options.systemPrompt) {
      messages.push({ role: 'system', content: options.systemPrompt })
    }

    messages.push({ role: 'user', content: userPrompt })

    const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: options.model,
        messages,
        max_tokens: options.maxTokens ?? 512,
        temperature: options.temperature ?? 0.8,
      }),
      cache: 'no-store',
    })

    if (!response.ok) {
      const retryAfterMs = parseRetryAfterMs(response.headers.get('retry-after'))

      if (isNonRetryableStatus(response.status)) {
        throw new NonRetryableError(`OpenAI request failed (${response.status})`)
      }

      if (isRetryableStatus(response.status)) {
        throw new RetryableError(
          `OpenAI request failed (${response.status})`,
          retryAfterMs,
        )
      }

      throw new Error(`OpenAI request failed (${response.status})`)
    }

    const payload = (await response.json()) as OpenAIChatCompletionResponse
    const output = payload.choices?.[0]?.message?.content ?? ''
    const promptTokens = payload.usage?.prompt_tokens ?? 0
    const completionTokens = payload.usage?.completion_tokens ?? 0
    const tokensUsed = promptTokens + completionTokens

    return {
      success: true,
      input: userPrompt,
      output,
      tokensUsed,
      costUsd: this.estimateCost(tokensUsed, options.model),
    }
  }
}
