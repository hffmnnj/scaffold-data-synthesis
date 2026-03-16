import { z } from "zod";

import { prisma } from "@/lib/db/client";
import { testConnection } from "@/lib/providers/local-llm";

const schema = z.object({
  type: z.enum(["ollama", "lmstudio", "vllm"]),
});

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as unknown;
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return Response.json({ error: "Invalid provider test payload" }, { status: 400 });
    }

    const provider = await prisma.provider.findFirst({
      where: { type: parsed.data.type },
    });

    if (!provider?.baseUrl) {
      return Response.json({ error: "Provider is not connected" }, { status: 400 });
    }

    await testConnection(provider.baseUrl);

    if (provider.status !== "connected") {
      await prisma.provider.update({
        where: { id: provider.id },
        data: { status: "connected" },
      });
    }

    return Response.json({ success: true, status: "connected" });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Local provider connection test failed";
    return Response.json({ error: message }, { status: 400 });
  }
}
