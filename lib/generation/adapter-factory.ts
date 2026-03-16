import { getProvider } from '@/lib/db/providers'

import type { ProviderAdapter } from './adapter-interface'
import { AnthropicAdapter } from './adapters/anthropic-adapter'
import { LocalLLMAdapter } from './adapters/local-llm-adapter'
import { OpenAIAdapter } from './adapters/openai-adapter'

export async function getAdapter(providerId: string): Promise<ProviderAdapter> {
  const provider = await getProvider(providerId)

  if (!provider) {
    throw new Error('Provider not found')
  }

  if (provider.type === 'anthropic') {
    return new AnthropicAdapter()
  }

  if (provider.type === 'openai') {
    return new OpenAIAdapter()
  }

  if (!provider.baseUrl) {
    throw new Error('Local provider base URL is required')
  }

  return new LocalLLMAdapter(provider.baseUrl)
}
