import { z } from "zod";

import { prisma } from "@/lib/db/client";
import { testConnection } from "@/lib/providers/openai";
import { getTokenStorage } from "@/lib/storage/storage-factory";

const requestSchema = z.object({
  apiKey: z.string().min(20),
});

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as unknown;
    const parsed = requestSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json({ error: "Invalid API key format" }, { status: 400 });
    }

    await testConnection(parsed.data.apiKey);

    const storage = await getTokenStorage();
    await storage.set("scaffold.providers.openai", "api-key", parsed.data.apiKey);

    const existing = await prisma.provider.findFirst({ where: { type: "openai" } });
    const provider = existing
      ? await prisma.provider.update({
          where: { id: existing.id },
          data: { status: "connected", name: "OpenAI" },
        })
      : await prisma.provider.create({
          data: {
            type: "openai",
            name: "OpenAI",
            status: "connected",
          },
        });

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
    const message = error instanceof Error ? error.message : "Failed to connect OpenAI";
    return Response.json({ error: message }, { status: 400 });
  }
}
