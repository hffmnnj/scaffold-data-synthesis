export type ProviderType = "anthropic" | "openai" | "ollama" | "lmstudio" | "vllm";

export type ProviderStatus = "disconnected" | "connecting" | "connected" | "error";

export interface Provider {
  id: string;
  type: ProviderType;
  name: string;
  status: ProviderStatus;
  baseUrl?: string;
  modelId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProviderModel {
  id: string;
  name: string;
  contextLength?: number;
}
