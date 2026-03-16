import type { ProviderModel } from "@/lib/types/provider";

const OPENAI_BASE_URL = "https://api.openai.com";

const ALLOWED_MODEL_IDS = new Set([
  "gpt-4o",
  "gpt-4o-mini",
  "gpt-4-turbo",
  "o1",
  "o1-mini",
  "gpt-3.5-turbo",
]);

interface OpenAIModelListResponse {
  data?: Array<{
    id: string;
  }>;
}

function buildHeaders(apiKey: string): HeadersInit {
  return {
    Authorization: `Bearer ${apiKey}`,
    "content-type": "application/json",
  };
}

export async function listModels(apiKey: string): Promise<ProviderModel[]> {
  const response = await fetch(`${OPENAI_BASE_URL}/v1/models`, {
    method: "GET",
    headers: buildHeaders(apiKey),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch OpenAI models");
  }

  const payload = (await response.json()) as OpenAIModelListResponse;
  const models = payload.data ?? [];

  return models
    .filter((model) => ALLOWED_MODEL_IDS.has(model.id))
    .map((model) => ({ id: model.id, name: model.id }));
}

export async function testConnection(apiKey: string): Promise<void> {
  const response = await fetch(`${OPENAI_BASE_URL}/v1/models`, {
    method: "GET",
    headers: buildHeaders(apiKey),
    cache: "no-store",
  });

  if (response.ok) {
    return;
  }

  if (response.status === 401 || response.status === 403) {
    throw new Error("OpenAI authentication failed");
  }

  throw new Error("Unable to connect to OpenAI");
}
