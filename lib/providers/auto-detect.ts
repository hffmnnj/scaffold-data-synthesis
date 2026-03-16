import { listModels as listLocalModels } from "@/lib/providers/local-llm";

interface LocalProviderDetection {
  available: boolean;
  models: string[];
  baseUrl: string;
}

export interface LocalProviderDetectionResult {
  ollama?: LocalProviderDetection;
  lmstudio?: LocalProviderDetection;
}

async function detect(baseUrl: string): Promise<LocalProviderDetection> {
  try {
    const models = await Promise.race([
      listLocalModels(baseUrl),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("timeout")), 2000);
      }),
    ]);

    return {
      available: true,
      models: models.map((model) => model.id),
      baseUrl,
    };
  } catch {
    return {
      available: false,
      models: [],
      baseUrl,
    };
  }
}

export async function detectLocalProviders(): Promise<LocalProviderDetectionResult> {
  const [ollama, lmstudio] = await Promise.all([
    detect("http://localhost:11434"),
    detect("http://localhost:1234"),
  ]);

  return {
    ollama,
    lmstudio,
  };
}
