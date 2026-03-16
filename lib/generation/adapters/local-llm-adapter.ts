import type {
  GenerateOptions,
  GenerationResult,
  ProviderAdapter,
} from '../adapter-interface'
import {
  NonRetryableError,
  RetryableError,
  isNonRetryableStatus,
  isRetryableStatus,
} from '../retry'

interface OpenAICompatibleResponse {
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

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, '')
}

export class LocalLLMAdapter implements ProviderAdapter {
  private readonly normalizedBaseUrl: string

  constructor(baseUrl: string) {
    this.normalizedBaseUrl = normalizeBaseUrl(baseUrl)
  }

  getName(): string {
    return 'local-llm'
  }

  estimateCost(_tokenCount: number, _model: string): number {
    return 0
  }

  async generate(
    userPrompt: string,
    options: GenerateOptions,
  ): Promise<GenerationResult> {
    if (!this.normalizedBaseUrl) {
      throw new NonRetryableError('Local provider base URL is missing')
    }

    const messages: Array<{ role: 'system' | 'user'; content: string }> = []
    if (options.systemPrompt) {
      messages.push({ role: 'system', content: options.systemPrompt })
    }
    messages.push({ role: 'user', content: userPrompt })

    const response = await fetch(
      `${this.normalizedBaseUrl}/v1/chat/completions`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: options.model,
          messages,
          max_tokens: options.maxTokens ?? 512,
          temperature: options.temperature ?? 0.8,
        }),
        cache: 'no-store',
      },
    )

    if (!response.ok) {
      if (isNonRetryableStatus(response.status)) {
        throw new NonRetryableError(
          `Local provider request failed (${response.status})`,
        )
      }

      if (isRetryableStatus(response.status)) {
        throw new RetryableError(`Local provider request failed (${response.status})`)
      }

      throw new Error(`Local provider request failed (${response.status})`)
    }

    const payload = (await response.json()) as OpenAICompatibleResponse
    const output = payload.choices?.[0]?.message?.content ?? ''
    const promptTokens = payload.usage?.prompt_tokens ?? 0
    const completionTokens = payload.usage?.completion_tokens ?? 0

    return {
      success: true,
      input: userPrompt,
      output,
      tokensUsed: promptTokens + completionTokens,
      costUsd: 0,
    }
  }
}
