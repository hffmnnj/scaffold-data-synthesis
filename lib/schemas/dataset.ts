import { z } from "zod";

export const TaskTypeSchema = z.enum([
  "classification",
  "qa",
  "summarization",
  "code-generation",
  "conversation",
  "custom",
]);

export const ExportFormatSchema = z.enum([
  "jsonl",
  "alpaca",
  "sharegpt",
  "csv",
  "text",
]);

export const CreateDatasetSchema = z.object({
  name: z.string().min(1).max(100),
  domain: z.string().min(10).max(2000),
  taskType: TaskTypeSchema,
  format: ExportFormatSchema,
  targetSize: z.number().int().min(10).max(100000),
  providerId: z.string().uuid(),
  modelId: z.string().min(1),
  systemPrompt: z.string().max(4000).optional(),
  maxTokensPerExample: z.number().int().positive().optional(),
  maxCostUsd: z.number().positive().optional(),
  concurrency: z.number().int().min(1).max(10).default(3),
});

export const UpdateDatasetSchema = CreateDatasetSchema.partial();
