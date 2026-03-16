import type { ProviderModel } from "@/lib/types/provider";

const ANTHROPIC_BASE_URL = "https://api.anthropic.com";
const ANTHROPIC_VERSION = "2023-06-01";

interface AnthropicModelListResponse {
  data?: Array<{
    id: string;
    display_name?: string;
    context_window?: number;
  }>;
}

function buildHeaders(apiKey: string): HeadersInit {
  return {
    "content-type": "application/json",
    "x-api-key": apiKey,
    "anthropic-version": ANTHROPIC_VERSION,
  };
}

export async function listModels(apiKey: string): Promise<ProviderModel[]> {
  const response = await fetch(`${ANTHROPIC_BASE_URL}/v1/models`, {
    method: "GET",
    headers: buildHeaders(apiKey),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch Anthropic models");
  }

  const payload = (await response.json()) as AnthropicModelListResponse;
  const models = payload.data ?? [];

  return models.map((model) => ({
    id: model.id,
    name: model.display_name ?? model.id,
    contextLength: model.context_window,
  }));
}

export async function testConnection(apiKey: string): Promise<void> {
  const response = await fetch(`${ANTHROPIC_BASE_URL}/v1/messages`, {
    method: "POST",
    headers: buildHeaders(apiKey),
    body: JSON.stringify({
      model: "claude-3-5-haiku-latest",
      max_tokens: 1,
      messages: [{ role: "user", content: "ping" }],
    }),
    cache: "no-store",
  });

  if (response.ok) {
    return;
  }

  if (response.status === 401 || response.status === 403) {
    throw new Error("Anthropic authentication failed");
  }

  throw new Error("Unable to connect to Anthropic");
}
