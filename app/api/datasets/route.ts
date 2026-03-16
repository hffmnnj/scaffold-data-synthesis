import { NextResponse } from "next/server";

import { CreateDatasetSchema } from "@/lib/schemas/dataset";
import { createDataset, listDatasets } from "@/lib/db/datasets";
import { enableWalMode, prisma } from "@/lib/db/client";

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");

    const validStatuses = ["draft", "locked", "generating", "complete"] as const;
    const filter =
      status && validStatuses.includes(status as (typeof validStatuses)[number])
        ? { status: status as (typeof validStatuses)[number] }
        : undefined;

    const datasets = await listDatasets(filter);

    await enableWalMode();
    const datasetsWithProvider = await Promise.all(
      datasets.map(async (dataset) => {
        const provider = await prisma.provider.findUnique({
          where: { id: dataset.providerId },
          select: { id: true, name: true, type: true, status: true },
        });
        return { ...dataset, provider };
      }),
    );

    return NextResponse.json({ datasets: datasetsWithProvider });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to list datasets";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body: unknown = await request.json();
    const parsed = CreateDatasetSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const dataset = await createDataset(parsed.data);
    return NextResponse.json({ dataset }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create dataset";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
