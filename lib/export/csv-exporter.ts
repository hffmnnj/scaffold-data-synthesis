import { enableWalMode, prisma } from "@/lib/db/client";
import { getDataset } from "@/lib/db/datasets";
import type { ExportOptions } from "@/lib/types/export";

const BATCH_SIZE = 100;

function escapeCsvField(value: string): string {
  if (
    value.includes(",") ||
    value.includes('"') ||
    value.includes("\n") ||
    value.includes("\r")
  ) {
    return '"' + value.replace(/"/g, '""') + '"';
  }
  return value;
}

function toCsvRow(fields: string[]): string {
  return fields.map(escapeCsvField).join(",") + "\n";
}

export async function* exportCsvStream(
  datasetId: string,
  options?: ExportOptions,
): AsyncGenerator<string> {
  await enableWalMode();

  const dataset = await getDataset(datasetId);
  if (!dataset) {
    throw new Error(`Dataset not found: ${datasetId}`);
  }

  const includeInvalid = options?.includeMetadata === true;

  const headers = includeInvalid
    ? ["instruction", "input", "output", "status", "tokens_used", "cost_usd"]
    : ["instruction", "input", "output"];

  yield toCsvRow(headers);

  let cursor: string | undefined;
  let hasMore = true;

  while (hasMore) {
    const examples = await prisma.example.findMany({
      where: {
        datasetId,
        status: includeInvalid ? undefined : { notIn: ["invalid", "duplicate"] },
      },
      orderBy: { createdAt: "asc" },
      take: BATCH_SIZE,
      ...(cursor
        ? { skip: 1, cursor: { id: cursor } }
        : {}),
      select: {
        id: true,
        input: true,
        output: true,
        status: true,
        tokensUsed: true,
        costUsd: true,
      },
    });

    if (examples.length === 0) {
      hasMore = false;
      break;
    }

    for (const example of examples) {
      const fields = includeInvalid
        ? [
            example.input,
            "",
            example.output,
            example.status,
            String(example.tokensUsed ?? ""),
            String(example.costUsd ?? ""),
          ]
        : [example.input, "", example.output];

      yield toCsvRow(fields);
    }

    cursor = examples[examples.length - 1].id;

    if (examples.length < BATCH_SIZE) {
      hasMore = false;
    }
  }
}

export async function exportCsv(
  datasetId: string,
  options?: ExportOptions,
): Promise<string> {
  const chunks: string[] = [];

  for await (const chunk of exportCsvStream(datasetId, options)) {
    chunks.push(chunk);
  }

  return chunks.join("");
}
