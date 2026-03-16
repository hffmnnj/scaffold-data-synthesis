import { NextResponse } from "next/server";

import { getDataset } from "@/lib/db/datasets";
import { exportJsonlStream } from "@/lib/export/jsonl-exporter";
import { exportAlpacaStream } from "@/lib/export/alpaca-exporter";
import { exportShareGptStream } from "@/lib/export/sharegpt-exporter";
import { exportCsvStream } from "@/lib/export/csv-exporter";
import { exportTextStream } from "@/lib/export/text-exporter";
import type { ExportFormat } from "@/lib/types/export";

const VALID_FORMATS: ExportFormat[] = ["jsonl", "alpaca", "sharegpt", "csv", "text"];

function isValidFormat(value: string): value is ExportFormat {
  return VALID_FORMATS.includes(value as ExportFormat);
}

function getStreamForFormat(
  format: ExportFormat,
  datasetId: string,
): AsyncGenerator<string> {
  switch (format) {
    case "jsonl":
      return exportJsonlStream(datasetId);
    case "alpaca":
      return exportAlpacaStream(datasetId);
    case "sharegpt":
      return exportShareGptStream(datasetId);
    case "csv":
      return exportCsvStream(datasetId);
    case "text":
      return exportTextStream(datasetId);
  }
}

interface RouteContext {
  params: { id: string };
}

export async function GET(
  request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const url = new URL(request.url);
    const format = url.searchParams.get("format") ?? "jsonl";
    const limitParam = url.searchParams.get("limit");
    const limit = limitParam ? Math.min(Math.max(1, parseInt(limitParam, 10)), 20) : 5;

    if (!isValidFormat(format)) {
      return NextResponse.json(
        { error: `Invalid format: ${format}. Valid formats: ${VALID_FORMATS.join(", ")}` },
        { status: 400 },
      );
    }

    const dataset = await getDataset(params.id);

    if (!dataset) {
      return NextResponse.json(
        { error: "Dataset not found" },
        { status: 404 },
      );
    }

    if (dataset.status !== "complete") {
      return NextResponse.json(
        { error: "Dataset is not complete. Only completed datasets can be previewed." },
        { status: 400 },
      );
    }

    // For JSONL, we count lines. For array formats, we need to handle differently.
    const stream = getStreamForFormat(format, params.id);
    const chunks: string[] = [];

    if (format === "jsonl") {
      // Each yield is one line (one example)
      let count = 0;
      for await (const line of stream) {
        chunks.push(line);
        count++;
        if (count >= limit) break;
      }
    } else if (format === "text") {
      // Each example is 4 yields (separator + header + instruction + output + footer)
      // But we track by "===EXAMPLE" markers
      let exampleCount = 0;
      for await (const chunk of stream) {
        if (chunk.startsWith("===EXAMPLE") && exampleCount >= limit) {
          break;
        }
        if (chunk.startsWith("===EXAMPLE")) {
          exampleCount++;
        }
        chunks.push(chunk);
      }
    } else if (format === "csv") {
      // First yield is header, then each yield is a row
      let rowCount = 0;
      for await (const chunk of stream) {
        chunks.push(chunk);
        rowCount++;
        if (rowCount > limit) break; // +1 for header row
      }
    } else {
      // JSON array formats (alpaca, sharegpt): collect limited items
      // The stream yields: "[\n", items with commas, "\n]"
      let itemCount = 0;
      for await (const chunk of stream) {
        if (chunk === "[\n" || chunk === "\n]") {
          chunks.push(chunk);
          continue;
        }
        itemCount++;
        if (itemCount <= limit) {
          chunks.push(chunk);
        }
        if (itemCount >= limit) {
          // Consume rest silently to avoid generator issues, then break
          chunks.push("\n]");
          break;
        }
      }
    }

    const preview = chunks.join("");

    return NextResponse.json({ preview, format });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate preview";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
