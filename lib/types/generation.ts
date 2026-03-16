export type JobStatus = "pending" | "running" | "paused" | "complete" | "failed";

export interface GenerationJob {
  id: string;
  datasetId: string;
  status: JobStatus;
  progress: number;
  totalTarget: number;
  startedAt?: Date;
  completedAt?: Date;
  errorMessage?: string;
  checkpoint?: JobCheckpoint;
}

export interface JobCheckpoint {
  completedCount: number;
  lastPromptIndex: number;
  savedAt: Date;
}

export interface GenerationProgress {
  completed: number;
  total: number;
  rate: number;
  eta: number;
  status: JobStatus;
  errors: number;
}

export interface GenerationResult {
  success: boolean;
  input: string;
  output: string;
  tokensUsed?: number;
  costUsd?: number;
  error?: string;
}
