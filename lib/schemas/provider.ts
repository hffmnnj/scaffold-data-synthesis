import { z } from "zod";

export const ProviderTypeSchema = z.enum([
  "anthropic",
  "openai",
  "ollama",
  "lmstudio",
  "vllm",
]);

export const ConnectProviderSchema = z.object({
  type: ProviderTypeSchema,
  apiKey: z.string().min(1).optional(),
  baseUrl: z.string().url().optional(),
});

export const LocalProviderConfigSchema = z.object({
  baseUrl: z.string().url(),
  type: z.enum(["ollama", "lmstudio", "vllm"]),
});
