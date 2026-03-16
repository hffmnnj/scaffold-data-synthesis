import { prisma } from "@/lib/db/client";
import { testConnection } from "@/lib/providers/openai";
import { getTokenStorage } from "@/lib/storage/storage-factory";

export async function POST(request: Request): Promise<Response> {
  void request;

  try {
    const storage = await getTokenStorage();
    const token =
      (await storage.get("scaffold.providers.openai", "api-key")) ??
      (await storage.get("scaffold.providers.openai", "access-token"));

    if (!token) {
      return Response.json({ error: "OpenAI is not connected" }, { status: 400 });
    }

    await testConnection(token);

    const provider = await prisma.provider.findFirst({ where: { type: "openai" } });
    if (provider && provider.status !== "connected") {
      await prisma.provider.update({
        where: { id: provider.id },
        data: { status: "connected" },
      });
    }

    return Response.json({ success: true, status: "connected" });
  } catch (error) {
    const provider = await prisma.provider.findFirst({ where: { type: "openai" } });
    if (provider) {
      await prisma.provider.update({
        where: { id: provider.id },
        data: { status: "error" },
      });
    }

    const message =
      error instanceof Error ? error.message : "OpenAI connection test failed";
    return Response.json({ error: message }, { status: 400 });
  }
}
