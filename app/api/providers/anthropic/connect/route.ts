import { z } from "zod";

import { prisma } from "@/lib/db/client";
import { testConnection } from "@/lib/providers/anthropic";
import { getTokenStorage } from "@/lib/storage/storage-factory";

const requestSchema = z.object({
  apiKey: z.string().min(20),
});

async function upsertAnthropicProvider(status: string) {
  const existing = await prisma.provider.findFirst({ where: { type: "anthropic" } });

  if (existing) {
    return prisma.provider.update({
      where: { id: existing.id },
      data: { status, name: "Anthropic" },
    });
  }

  return prisma.provider.create({
    data: {
      type: "anthropic",
      name: "Anthropic",
      status,
    },
  });
}

export async function POST(request: Request): Promise<Response> {
  try {
    const json = (await request.json()) as unknown;
    const parsed = requestSchema.safeParse(json);

    if (!parsed.success) {
      return Response.json(
        { error: "Invalid API key format" },
        { status: 400 },
      );
    }

    await testConnection(parsed.data.apiKey);

    const storage = await getTokenStorage();
    await storage.set("scaffold.providers.anthropic", "api-key", parsed.data.apiKey);

    const provider = await upsertAnthropicProvider("connected");
    return Response.json({
      success: true,
      provider: {
        id: provider.id,
        type: provider.type,
        status: provider.status,
        modelId: provider.modelId,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to connect Anthropic";
    return Response.json({ error: message }, { status: 400 });
  }
}
