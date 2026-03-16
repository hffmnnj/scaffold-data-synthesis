import { z } from "zod";

import { prisma } from "@/lib/db/client";

const schema = z.object({
  type: z.enum(["ollama", "lmstudio", "vllm"]),
});

export async function DELETE(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as unknown;
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return Response.json({ error: "Invalid disconnect payload" }, { status: 400 });
    }

    const provider = await prisma.provider.findFirst({
      where: { type: parsed.data.type },
    });

    if (provider) {
      await prisma.provider.update({
        where: { id: provider.id },
        data: {
          status: "disconnected",
          baseUrl: null,
          modelId: null,
        },
      });
    }

    return Response.json({ success: true });
  } catch {
    return Response.json({ error: "Failed to disconnect provider" }, { status: 400 });
  }
}
