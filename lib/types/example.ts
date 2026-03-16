export type ExampleStatus = "valid" | "invalid" | "duplicate";

export interface Example {
  id: string;
  jobId: string;
  datasetId: string;
  input: string;
  output: string;
  status: ExampleStatus;
  tokensUsed?: number;
  costUsd?: number;
  createdAt: Date;
  metadata?: Record<string, unknown>;
}
