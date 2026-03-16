import { z } from "zod";

import { prisma } from "@/lib/db/client";
import { testConnection } from "@/lib/providers/local-llm";

const schema = z.object({
  type: z.enum(["ollama", "lmstudio", "vllm"]),
  baseUrl: z.string().url(),
});

const providerNames: Record<"ollama" | "lmstudio" | "vllm", string> = {
  ollama: "Ollama",
  lmstudio: "LM Studio",
  vllm: "vLLM",
};

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as unknown;
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return Response.json({ error: "Invalid local provider payload" }, { status: 400 });
    }

    await testConnection(parsed.data.baseUrl);

    const existing = await prisma.provider.findFirst({
      where: { type: parsed.data.type },
    });

    const provider = existing
      ? await prisma.provider.update({
          where: { id: existing.id },
          data: {
            name: providerNames[parsed.data.type],
            status: "connected",
            baseUrl: parsed.data.baseUrl,
          },
        })
      : await prisma.provider.create({
          data: {
            type: parsed.data.type,
            name: providerNames[parsed.data.type],
            status: "connected",
            baseUrl: parsed.data.baseUrl,
          },
        });

    return Response.json({
      success: true,
      provider: {
        id: provider.id,
        type: provider.type,
        status: provider.status,
        modelId: provider.modelId,
        baseUrl: provider.baseUrl,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to connect local provider";
    return Response.json({ error: message }, { status: 400 });
  }
}
