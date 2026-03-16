import { NextResponse } from "next/server";

import { getDataset } from "@/lib/db/datasets";
import { exportJsonlStream } from "@/lib/export/jsonl-exporter";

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

    if (dataset.status !== "complete") {
      return NextResponse.json(
        { error: "Dataset is not complete. Only completed datasets can be exported." },
        { status: 400 },
      );
    }

    const safeName = dataset.name.replace(/[^a-zA-Z0-9_-]/g, "_");

    const stream = new ReadableStream({
      async start(controller) {
        try {
          const encoder = new TextEncoder();
          for await (const line of exportJsonlStream(params.id)) {
            controller.enqueue(encoder.encode(line));
          }
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson",
        "Content-Disposition": `attachment; filename="${safeName}.jsonl"`,
        "Transfer-Encoding": "chunked",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to export dataset";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
