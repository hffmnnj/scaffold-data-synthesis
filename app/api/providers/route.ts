import { prisma } from "@/lib/db/client";

export async function GET(request: Request): Promise<Response> {
  void request;

  const providers = await prisma.provider.findMany({
    orderBy: { createdAt: "asc" },
  });

  return Response.json({ providers });
}
