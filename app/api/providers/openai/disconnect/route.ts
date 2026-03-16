import { prisma } from "@/lib/db/client";
import { getTokenStorage } from "@/lib/storage/storage-factory";

export async function DELETE(request: Request): Promise<Response> {
  void request;

  const storage = await getTokenStorage();
  await storage.delete("scaffold.providers.openai", "api-key");
  await storage.delete("scaffold.providers.openai", "access-token");
  await storage.delete("scaffold.providers.openai", "refresh-token");

  const provider = await prisma.provider.findFirst({ where: { type: "openai" } });
  if (provider) {
    await prisma.provider.update({
      where: { id: provider.id },
      data: { status: "disconnected", modelId: null },
    });
  }

  return Response.json({ success: true });
}
