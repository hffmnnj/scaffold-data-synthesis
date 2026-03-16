import { listModels, refreshModels } from "@/lib/providers/model-registry";

interface RouteContext {
  params: {
    id: string;
  };
}

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const url = new URL(request.url);
  const forceRefresh = url.searchParams.get("refresh") === "1";

  const models = forceRefresh
    ? await refreshModels(context.params.id)
    : await listModels(context.params.id);

  return Response.json({ models });
}
