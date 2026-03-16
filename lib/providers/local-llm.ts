import type { ProviderModel } from "@/lib/types/provider";

interface OpenAICompatibleModelListResponse {
  data?: Array<{
    id: string;
  }>;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "");
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      cache: "no-store",
    });
  } finally {
    clearTimeout(timeout);
  }
}

export async function listModels(baseUrl: string): Promise<ProviderModel[]> {
  const normalized = normalizeBaseUrl(baseUrl);
  const response = await fetch(`${normalized}/v1/models`, {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch local models");
  }

  const payload = (await response.json()) as OpenAICompatibleModelListResponse;
  return (payload.data ?? []).map((model) => ({
    id: model.id,
    name: model.id,
  }));
}

export async function testConnection(baseUrl: string): Promise<void> {
  const normalized = normalizeBaseUrl(baseUrl);
  const response = await fetchWithTimeout(
    `${normalized}/v1/models`,
    { method: "GET" },
    3000,
  );

  if (!response.ok) {
    throw new Error("Unable to connect to local provider");
  }
}

export async function generate(params: {
  baseUrl: string;
  modelId: string;
  messages: ChatMessage[];
}): Promise<string> {
  const normalized = normalizeBaseUrl(params.baseUrl);
  const response = await fetch(`${normalized}/v1/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: params.modelId,
      messages: params.messages,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Local generation request failed");
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  return payload.choices?.[0]?.message?.content ?? "";
}
