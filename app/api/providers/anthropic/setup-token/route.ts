import { z } from "zod";

import { prisma } from "@/lib/db/client";
import { testConnection } from "@/lib/providers/anthropic";
import { getTokenStorage } from "@/lib/storage/storage-factory";

const requestSchema = z.object({
  setupToken: z.string().min(20),
});

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as unknown;
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "Invalid setup token format" }, { status: 400 });
    }

    await testConnection(parsed.data.setupToken);

    const storage = await getTokenStorage();
    await storage.set(
      "scaffold.providers.anthropic",
      "setup-token",
      parsed.data.setupToken,
    );

    const existing = await prisma.provider.findFirst({ where: { type: "anthropic" } });
    const provider = existing
      ? await prisma.provider.update({
          where: { id: existing.id },
          data: { status: "connected", name: "Anthropic" },
        })
      : await prisma.provider.create({
          data: {
            type: "anthropic",
            name: "Anthropic",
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
    const message =
      error instanceof Error ? error.message : "Failed to connect using setup token";
    return Response.json({ error: message }, { status: 400 });
  }
}
