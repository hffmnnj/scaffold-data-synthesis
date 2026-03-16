import { detectLocalProviders } from "@/lib/providers/auto-detect";

export async function GET(request: Request): Promise<Response> {
  void request;

  const detected = await detectLocalProviders();
  return Response.json(detected);
}
