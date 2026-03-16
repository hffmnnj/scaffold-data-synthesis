export interface GenerateOptions {
  model: string
  maxTokens?: number
  temperature?: number
  systemPrompt?: string
}

export interface GenerationResult {
  success: boolean
  input: string
  output: string
  tokensUsed?: number
  costUsd?: number
  error?: string
}

export interface ProviderAdapter {
  generate(userPrompt: string, options: GenerateOptions): Promise<GenerationResult>
  getName(): string
  estimateCost(tokenCount: number, model: string): number
}
