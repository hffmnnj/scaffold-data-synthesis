import { NextResponse } from "next/server";

import { getDataset } from "@/lib/db/datasets";
import { exportShareGptStream } from "@/lib/export/sharegpt-exporter";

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
          for await (const chunk of exportShareGptStream(params.id)) {
            controller.enqueue(encoder.encode(chunk));
          }
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="${safeName}-sharegpt.json"`,
        "Transfer-Encoding": "chunked",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to export dataset";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
