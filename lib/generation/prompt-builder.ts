import type { DatasetConfig } from '@/lib/types/dataset'

import { PROMPT_TEMPLATES } from './prompt-templates'

const DIVERSITY_SEEDS = [
  'focus on edge cases and uncommon scenarios',
  'focus on practical real-world situations',
  'focus on concise and high-signal instruction style',
]

const JSON_OUTPUT_INSTRUCTIONS = [
  'Return ONLY valid JSON with this exact structure:',
  '{ "instruction": "...", "input": "...", "output": "..." }',
  'Do not include markdown fences or extra commentary.',
]

export class PromptBuilder {
  constructor(private readonly dataset: DatasetConfig) {}

  buildSystemPrompt(): string {
    const template = PROMPT_TEMPLATES[this.dataset.taskType]
    const parts = [
      template.systemPrompt,
      `Domain: ${this.dataset.domain}`,
      `Task type: ${this.dataset.taskType}`,
      `Output format target: ${this.dataset.format}`,
      JSON_OUTPUT_INSTRUCTIONS.join('\n'),
    ]

    if (this.dataset.systemPrompt) {
      parts.push(`Additional instructions: ${this.dataset.systemPrompt}`)
    }

    return parts.join('\n\n')
  }

  buildUserPrompt(index: number): string {
    const template = PROMPT_TEMPLATES[this.dataset.taskType]
    const seed = DIVERSITY_SEEDS[index % DIVERSITY_SEEDS.length]

    return template.userPromptTemplate
      .replace('{domain}', this.dataset.domain)
      .replace('{format}', this.dataset.format)
      .replace('{index}', String(index + 1))
      .replace('{seed}', seed)
  }

  previewPrompt(): { system: string; user: string } {
    return {
      system: this.buildSystemPrompt(),
      user: this.buildUserPrompt(0),
    }
  }
}
