import type { TaskType } from '@/lib/types/dataset'

export interface PromptTemplate {
  systemPrompt: string
  userPromptTemplate: string
}

export const PROMPT_TEMPLATES: Record<TaskType, PromptTemplate> = {
  classification: {
    systemPrompt:
      'You are a data generator for text classification tasks. Produce realistic, diverse, and domain-specific training examples.',
    userPromptTemplate:
      'Generate a classification example for domain: {domain}. Format: {format}. Example #{index}. Perspective: {seed}.',
  },
  qa: {
    systemPrompt:
      'You are a data generator for question-answering datasets. Produce grounded questions with clear and correct answers.',
    userPromptTemplate:
      'Generate a Q&A example for domain: {domain}. Format: {format}. Example #{index}. Perspective: {seed}.',
  },
  summarization: {
    systemPrompt:
      'You are a data generator for summarization tasks. Produce source content and concise, faithful summaries.',
    userPromptTemplate:
      'Generate a summarization example for domain: {domain}. Format: {format}. Example #{index}. Perspective: {seed}.',
  },
  'code-generation': {
    systemPrompt:
      'You are a data generator for code generation tasks. Produce practical programming prompts with correct, runnable solutions.',
    userPromptTemplate:
      'Generate a code-generation example for domain: {domain}. Format: {format}. Example #{index}. Perspective: {seed}.',
  },
  conversation: {
    systemPrompt:
      'You are a data generator for multi-turn conversation tasks. Produce natural and context-consistent dialogue pairs.',
    userPromptTemplate:
      'Generate a conversation example for domain: {domain}. Format: {format}. Example #{index}. Perspective: {seed}.',
  },
  custom: {
    systemPrompt:
      'You are a synthetic data generator. Follow the dataset instructions strictly and produce clean training examples.',
    userPromptTemplate:
      'Generate a custom training example for domain: {domain}. Format: {format}. Example #{index}. Perspective: {seed}.',
  },
}
