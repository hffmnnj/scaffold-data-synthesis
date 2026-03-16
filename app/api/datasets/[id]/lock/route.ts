import { NextResponse } from "next/server";

import { getDataset, lockDataset } from "@/lib/db/datasets";
import { getProvider } from "@/lib/db/providers";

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

    if (dataset.status === "locked" || dataset.status === "generating") {
      return NextResponse.json(
        { error: `Dataset is already ${dataset.status}` },
        { status: 409 },
      );
    }

    // Validate completeness — all required fields must be present
    const requiredFields: Array<{ field: string; value: unknown }> = [
      { field: "name", value: dataset.name },
      { field: "domain", value: dataset.domain },
      { field: "taskType", value: dataset.taskType },
      { field: "format", value: dataset.format },
      { field: "targetSize", value: dataset.targetSize },
      { field: "providerId", value: dataset.providerId },
      { field: "modelId", value: dataset.modelId },
    ];

    const missing = requiredFields
      .filter(({ value }) => !value)
      .map(({ field }) => field);

    if (missing.length > 0) {
      return NextResponse.json(
        {
          error: "Dataset configuration is incomplete",
          missingFields: missing,
        },
        { status: 400 },
      );
    }

    // Validate provider is connected
    const provider = await getProvider(dataset.providerId);

    if (!provider) {
      return NextResponse.json(
        { error: "Provider not found" },
        { status: 400 },
      );
    }

    if (provider.status !== "connected") {
      return NextResponse.json(
        {
          error: `Provider "${provider.name}" is not connected (status: ${provider.status})`,
        },
        { status: 400 },
      );
    }

    const locked = await lockDataset(params.id);
    return NextResponse.json({ dataset: locked });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to lock dataset";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
