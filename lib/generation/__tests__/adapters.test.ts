import { AnthropicAdapter } from '@/lib/generation/adapters/anthropic-adapter'
import { LocalLLMAdapter } from '@/lib/generation/adapters/local-llm-adapter'
import { OpenAIAdapter } from '@/lib/generation/adapters/openai-adapter'
import { RetryableError } from '@/lib/generation/retry'
import { getTokenStorage } from '@/lib/storage/storage-factory'

jest.mock('@/lib/storage/storage-factory', () => ({
  getTokenStorage: jest.fn(),
}))

describe('generation adapters', () => {
  const originalFetch = global.fetch

  beforeEach(() => {
    jest.clearAllMocks()
  })

  afterEach(() => {
    global.fetch = originalFetch
  })

  it('generates successfully through AnthropiAdapter', async () => {
    ;(getTokenStorage as jest.Mock).mockResolvedValue({
      get: jest.fn().mockResolvedValue('test-key'),
    })

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        content: [{ text: '{"instruction":"a","input":"b","output":"c"}' }],
        usage: { input_tokens: 100, output_tokens: 50 },
      }),
    }) as unknown as typeof fetch

    const adapter = new AnthropicAdapter()
    const result = await adapter.generate('hello', { model: 'claude-3-5-sonnet' })

    expect(result.success).toBe(true)
    expect(result.output).toContain('instruction')
    expect(result.tokensUsed).toBe(150)
  })

  it('detects anthropic 429 with retry-after', async () => {
    ;(getTokenStorage as jest.Mock).mockResolvedValue({
      get: jest.fn().mockResolvedValue('test-key'),
    })

    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
      headers: {
        get: () => '2',
      },
    }) as unknown as typeof fetch

    const adapter = new AnthropicAdapter()

    await expect(
      adapter.generate('hello', { model: 'claude-3-5-sonnet' }),
    ).rejects.toEqual(expect.objectContaining({
      name: 'RetryableError',
      retryAfterMs: 2000,
    } as Partial<RetryableError>))
  })

  it('generates successfully through OpenAI adapter', async () => {
    ;(getTokenStorage as jest.Mock).mockResolvedValue({
      get: jest.fn().mockResolvedValue('test-key'),
    })

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'ok-response' } }],
        usage: { prompt_tokens: 20, completion_tokens: 10 },
      }),
    }) as unknown as typeof fetch

    const adapter = new OpenAIAdapter()
    const result = await adapter.generate('hello', { model: 'gpt-4o-mini' })

    expect(result.success).toBe(true)
    expect(result.output).toBe('ok-response')
    expect(result.tokensUsed).toBe(30)
  })

  it('generates successfully through local adapter', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'local-ok' } }],
      }),
    }) as unknown as typeof fetch

    const adapter = new LocalLLMAdapter('http://localhost:1234')
    const result = await adapter.generate('hello', { model: 'llama3' })

    expect(result.success).toBe(true)
    expect(result.output).toBe('local-ok')
    expect(result.costUsd).toBe(0)
  })

  it('detects local 429 as retryable', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
    }) as unknown as typeof fetch

    const adapter = new LocalLLMAdapter('http://localhost:1234')

    await expect(adapter.generate('hello', { model: 'llama3' })).rejects.toEqual(
      expect.objectContaining({ name: 'RetryableError' }),
    )
  })
})
