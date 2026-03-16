import { prisma } from "@/lib/db/client";
import { listModels as listAnthropicModels } from "@/lib/providers/anthropic";
import { listModels as listLocalModels } from "@/lib/providers/local-llm";
import { listModels as listOpenAiModels } from "@/lib/providers/openai";
import { getTokenStorage } from "@/lib/storage/storage-factory";
import type { ProviderModel } from "@/lib/types/provider";

interface CacheEntry {
  expiresAt: number;
  models: ProviderModel[];
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 5 * 60 * 1000;

async function loadModels(providerId: string): Promise<ProviderModel[]> {
  const provider = await prisma.provider.findUnique({ where: { id: providerId } });
  if (!provider) {
    return [];
  }

  if (provider.type === "anthropic") {
    const storage = await getTokenStorage();
    const token =
      (await storage.get("scaffold.providers.anthropic", "api-key")) ??
      (await storage.get("scaffold.providers.anthropic", "setup-token"));

    if (!token) {
      return [];
    }

    return listAnthropicModels(token);
  }

  if (provider.type === "openai") {
    const storage = await getTokenStorage();
    const token =
      (await storage.get("scaffold.providers.openai", "api-key")) ??
      (await storage.get("scaffold.providers.openai", "access-token"));

    if (!token) {
      return [];
    }

    return listOpenAiModels(token);
  }

  if (!provider.baseUrl) {
    return [];
  }

  return listLocalModels(provider.baseUrl);
}

export async function listModels(providerId: string): Promise<ProviderModel[]> {
  const cached = cache.get(providerId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.models;
  }

  try {
    const models = await loadModels(providerId);
    cache.set(providerId, {
      models,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
    return models;
  } catch {
    return [];
  }
}

export async function refreshModels(providerId: string): Promise<ProviderModel[]> {
  cache.delete(providerId);
  return listModels(providerId);
}
