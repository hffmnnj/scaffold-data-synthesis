import { listModels } from "@/lib/providers/openai";
import { getTokenStorage } from "@/lib/storage/storage-factory";

export async function GET(request: Request): Promise<Response> {
  void request;

  try {
    const storage = await getTokenStorage();
    const token =
      (await storage.get("scaffold.providers.openai", "api-key")) ??
      (await storage.get("scaffold.providers.openai", "access-token"));

    if (!token) {
      return Response.json({ models: [] });
    }

    const models = await listModels(token);
    return Response.json({ models });
  } catch {
    return Response.json({ models: [] });
  }
}
