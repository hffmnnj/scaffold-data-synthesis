import { enableWalMode, prisma } from "@/lib/db/client";
import { getDataset } from "@/lib/db/datasets";
import type { ExportOptions } from "@/lib/types/export";

const BATCH_SIZE = 100;

export async function* exportTextStream(
  datasetId: string,
  options?: ExportOptions,
): AsyncGenerator<string> {
  await enableWalMode();

  const dataset = await getDataset(datasetId);
  if (!dataset) {
    throw new Error(`Dataset not found: ${datasetId}`);
  }

  const includeInvalid = options?.includeMetadata === true;

  let cursor: string | undefined;
  let hasMore = true;
  let exampleNumber = 0;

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
      },
    });

    if (examples.length === 0) {
      hasMore = false;
      break;
    }

    for (const example of examples) {
      exampleNumber++;

      if (exampleNumber > 1) {
        yield "\n";
      }

      yield `===EXAMPLE ${exampleNumber}===\n`;
      yield `INSTRUCTION: ${example.input}\n`;
      yield `OUTPUT: ${example.output}\n`;
      yield "=====\n";
    }

    cursor = examples[examples.length - 1].id;

    if (examples.length < BATCH_SIZE) {
      hasMore = false;
    }
  }
}

export async function exportText(
  datasetId: string,
  options?: ExportOptions,
): Promise<string> {
  const chunks: string[] = [];

  for await (const chunk of exportTextStream(datasetId, options)) {
    chunks.push(chunk);
  }

  return chunks.join("");
}
