import { NextResponse } from "next/server";

import { UpdateDatasetSchema } from "@/lib/schemas/dataset";
import { getDataset, updateDataset, deleteDataset } from "@/lib/db/datasets";

interface RouteContext {
  params: { id: string };
}

export async function GET(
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

    return NextResponse.json({ dataset });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch dataset";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const existing = await getDataset(params.id);

    if (!existing) {
      return NextResponse.json(
        { error: "Dataset not found" },
        { status: 404 },
      );
    }

    if (existing.status === "locked" || existing.status === "generating") {
      return NextResponse.json(
        {
          error: `Cannot update dataset with status "${existing.status}"`,
        },
        { status: 409 },
      );
    }

    const body: unknown = await request.json();
    const parsed = UpdateDatasetSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const dataset = await updateDataset(params.id, parsed.data);
    return NextResponse.json({ dataset });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update dataset";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const existing = await getDataset(params.id);

    if (!existing) {
      return NextResponse.json(
        { error: "Dataset not found" },
        { status: 404 },
      );
    }

    if (existing.status === "generating") {
      return NextResponse.json(
        { error: "Cannot delete dataset while generating" },
        { status: 409 },
      );
    }

    await deleteDataset(params.id);
    return NextResponse.json({ success: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete dataset";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
