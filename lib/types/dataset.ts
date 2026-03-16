export type TaskType =
  | "classification"
  | "qa"
  | "summarization"
  | "code-generation"
  | "conversation"
  | "custom";

export type DatasetStatus = "draft" | "locked" | "generating" | "complete";

export type ExportFormat = "jsonl" | "alpaca" | "sharegpt" | "csv" | "text";

export interface DatasetConfig {
  id: string;
  name: string;
  domain: string;
  taskType: TaskType;
  format: ExportFormat;
  targetSize: number;
  status: DatasetStatus;
  providerId: string;
  modelId: string;
  systemPrompt?: string;
  maxTokensPerExample?: number;
  maxCostUsd?: number;
  concurrency: number;
  createdAt: Date;
  updatedAt: Date;
}
