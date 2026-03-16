import { NextResponse } from "next/server";

import { getDataset, unlockDataset } from "@/lib/db/datasets";

interface RouteContext {
  params: { id: string };
}

export async function POST(
  _request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const dataset = await getDataset(params.id);

    if (!dataset) {
      return NextResponse.json(
        { error: "Dataset not found" },
        { status: 404 },
      );
    }

    if (dataset.status === "generating") {
      return NextResponse.json(
        { error: "Cannot unlock dataset while generating" },
        { status: 409 },
      );
    }

    if (dataset.status === "draft") {
      return NextResponse.json(
        { error: "Dataset is already a draft" },
        { status: 409 },
      );
    }

    const unlocked = await unlockDataset(params.id);
    return NextResponse.json({ dataset: unlocked });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to unlock dataset";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
