import { enableWalMode, prisma } from "@/lib/db/client";
import { getDataset } from "@/lib/db/datasets";
import type { ExportOptions, JsonlExample, JsonlMessage } from "@/lib/types/export";

const BATCH_SIZE = 100;

function buildMessages(
  input: string,
  output: string,
  systemMessage?: string,
): JsonlMessage[] {
  const messages: JsonlMessage[] = [];

  if (systemMessage) {
    messages.push({ role: "system", content: systemMessage });
  }

  messages.push({ role: "user", content: input });
  messages.push({ role: "assistant", content: output });

  return messages;
}

export async function* exportJsonlStream(
  datasetId: string,
  options?: ExportOptions,
): AsyncGenerator<string> {
  await enableWalMode();

  const dataset = await getDataset(datasetId);
  if (!dataset) {
    throw new Error(`Dataset not found: ${datasetId}`);
  }

  const systemMessage = dataset.systemPrompt ?? dataset.domain;
  const includeInvalid = options?.includeMetadata === true;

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
        metadata: true,
      },
    });

    if (examples.length === 0) {
      hasMore = false;
      break;
    }

    for (const example of examples) {
      const messages = buildMessages(
        example.input,
        example.output,
        systemMessage,
      );

      const jsonlEntry: JsonlExample = { messages };

      if (options?.includeMetadata) {
        const entry = jsonlEntry as JsonlExample & {
          _metadata: {
            status: string;
            tokensUsed: number | null;
            costUsd: number | null;
          };
        };
        entry._metadata = {
          status: example.status,
          tokensUsed: example.tokensUsed,
          costUsd: example.costUsd,
        };
      }

      yield JSON.stringify(jsonlEntry) + "\n";
    }

    cursor = examples[examples.length - 1].id;

    if (examples.length < BATCH_SIZE) {
      hasMore = false;
    }
  }
}

export async function exportJsonl(
  datasetId: string,
  options?: ExportOptions,
): Promise<string> {
  const lines: string[] = [];

  for await (const line of exportJsonlStream(datasetId, options)) {
    lines.push(line);
  }

  return lines.join("");
}
