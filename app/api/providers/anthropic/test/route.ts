import { prisma } from "@/lib/db/client";
import { testConnection } from "@/lib/providers/anthropic";
import { getTokenStorage } from "@/lib/storage/storage-factory";

export async function POST(request: Request): Promise<Response> {
  void request;

  try {
    const storage = await getTokenStorage();
    const apiKey =
      (await storage.get("scaffold.providers.anthropic", "api-key")) ??
      (await storage.get("scaffold.providers.anthropic", "setup-token"));

    if (!apiKey) {
      return Response.json({ error: "Anthropic is not connected" }, { status: 400 });
    }

    await testConnection(apiKey);

    const provider = await prisma.provider.findFirst({ where: { type: "anthropic" } });
    if (provider && provider.status !== "connected") {
      await prisma.provider.update({
        where: { id: provider.id },
        data: { status: "connected" },
      });
    }

    return Response.json({ success: true, status: "connected" });
  } catch (error) {
    const provider = await prisma.provider.findFirst({ where: { type: "anthropic" } });
    if (provider) {
      await prisma.provider.update({
        where: { id: provider.id },
        data: { status: "error" },
      });
    }

    const message =
      error instanceof Error ? error.message : "Anthropic connection test failed";
    return Response.json({ error: message }, { status: 400 });
  }
}
