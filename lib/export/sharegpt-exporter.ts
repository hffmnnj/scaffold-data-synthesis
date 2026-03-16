import { enableWalMode, prisma } from "@/lib/db/client";
import { getDataset } from "@/lib/db/datasets";
import type { ExportOptions, ShareGptExample } from "@/lib/types/export";

const BATCH_SIZE = 100;

export async function* exportShareGptStream(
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
  let isFirst = true;

  yield "[\n";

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
      const entry: ShareGptExample = {
        conversations: [
          { from: "human", value: example.input },
          { from: "gpt", value: example.output },
        ],
      };

      const prefix = isFirst ? "  " : ",\n  ";
      yield prefix + JSON.stringify(entry);
      isFirst = false;
    }

    cursor = examples[examples.length - 1].id;

    if (examples.length < BATCH_SIZE) {
      hasMore = false;
    }
  }

  yield "\n]";
}

export async function exportShareGpt(
  datasetId: string,
  options?: ExportOptions,
): Promise<ShareGptExample[]> {
  await enableWalMode();

  const dataset = await getDataset(datasetId);
  if (!dataset) {
    throw new Error(`Dataset not found: ${datasetId}`);
  }

  const includeInvalid = options?.includeMetadata === true;

  const examples = await prisma.example.findMany({
    where: {
      datasetId,
      status: includeInvalid ? undefined : { notIn: ["invalid", "duplicate"] },
    },
    orderBy: { createdAt: "asc" },
    select: {
      input: true,
      output: true,
    },
  });

  return examples.map((example) => ({
    conversations: [
      { from: "human" as const, value: example.input },
      { from: "gpt" as const, value: example.output },
    ],
  }));
}
