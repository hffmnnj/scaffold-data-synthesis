import { prisma } from "@/lib/db/client";
import { getTokenStorage } from "@/lib/storage/storage-factory";

export async function DELETE(request: Request): Promise<Response> {
  void request;

  const storage = await getTokenStorage();
  await storage.delete("scaffold.providers.anthropic", "api-key");
  await storage.delete("scaffold.providers.anthropic", "setup-token");

  const provider = await prisma.provider.findFirst({ where: { type: "anthropic" } });
  if (provider) {
    await prisma.provider.update({
      where: { id: provider.id },
      data: { status: "disconnected", modelId: null },
    });
  }

  return Response.json({ success: true });
}
