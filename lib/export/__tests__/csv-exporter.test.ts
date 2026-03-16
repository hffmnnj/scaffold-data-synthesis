import { exportCsv, exportCsvStream } from "../csv-exporter";
import { prisma } from "@/lib/db/client";
import { getDataset } from "@/lib/db/datasets";

jest.mock("@/lib/db/client", () => ({
  enableWalMode: jest.fn().mockResolvedValue(undefined),
  prisma: {
    example: {
      findMany: jest.fn(),
    },
  },
}));

jest.mock("@/lib/db/datasets", () => ({
  getDataset: jest.fn(),
}));

const mockGetDataset = getDataset as jest.MockedFunction<typeof getDataset>;
const mockFindMany = prisma.example.findMany as jest.MockedFunction<
  typeof prisma.example.findMany
>;

const MOCK_DATASET = {
  id: "ds-1",
  name: "Test Dataset",
  domain: "Customer support",
  taskType: "qa",
  format: "csv",
  targetSize: 100,
  status: "complete",
  providerId: "prov-1",
  modelId: "gpt-4",
  systemPrompt: null,
  maxTokensPerExample: null,
  maxCostUsd: null,
  concurrency: 3,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("CSV Exporter", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetDataset.mockResolvedValue(MOCK_DATASET as ReturnType<typeof getDataset> extends Promise<infer T> ? T : never);
  });

  describe("exportCsv", () => {
    it("includes header row", async () => {
      mockFindMany.mockResolvedValueOnce([] as never);

      const result = await exportCsv("ds-1");

      expect(result).toMatch(/^instruction,input,output\n/);
    });

    it("produces correct number of rows", async () => {
      const examples = [
        { id: "ex-1", input: "Question 1", output: "Answer 1", status: "valid", tokensUsed: 10, costUsd: 0.001 },
        { id: "ex-2", input: "Question 2", output: "Answer 2", status: "valid", tokensUsed: 20, costUsd: 0.002 },
        { id: "ex-3", input: "Question 3", output: "Answer 3", status: "valid", tokensUsed: 30, costUsd: 0.003 },
      ];

      mockFindMany.mockResolvedValueOnce(examples as never);

      const result = await exportCsv("ds-1");
      // Split by newline, filter empty trailing line
      const lines = result.split("\n").filter((l) => l.length > 0);

      // 1 header + 3 data rows
      expect(lines).toHaveLength(4);
    });

    it("properly escapes fields with commas", async () => {
      const examples = [
        {
          id: "ex-1",
          input: "Hello, world",
          output: "Hi, there",
          status: "valid",
          tokensUsed: 10,
          costUsd: 0.001,
        },
      ];

      mockFindMany.mockResolvedValueOnce(examples as never);

      const result = await exportCsv("ds-1");

      // Fields with commas should be quoted
      expect(result).toContain('"Hello, world"');
      expect(result).toContain('"Hi, there"');
    });

    it("properly escapes fields with quotes", async () => {
      const examples = [
        {
          id: "ex-1",
          input: 'She said "hello"',
          output: "Normal output",
          status: "valid",
          tokensUsed: 10,
          costUsd: 0.001,
        },
      ];

      mockFindMany.mockResolvedValueOnce(examples as never);

      const result = await exportCsv("ds-1");

      // Quotes should be doubled and field should be quoted
      expect(result).toContain('"She said ""hello"""');
    });

    it("properly escapes fields with newlines", async () => {
      const examples = [
        {
          id: "ex-1",
          input: "Line 1\nLine 2",
          output: "Output",
          status: "valid",
          tokensUsed: 10,
          costUsd: 0.001,
        },
      ];

      mockFindMany.mockResolvedValueOnce(examples as never);

      const result = await exportCsv("ds-1");

      // Field with newline should be quoted
      expect(result).toContain('"Line 1\nLine 2"');
    });

    it("throws when dataset not found", async () => {
      mockGetDataset.mockResolvedValue(null);

      await expect(exportCsv("nonexistent")).rejects.toThrow(
        "Dataset not found",
      );
    });
  });

  describe("exportCsvStream", () => {
    it("yields header as first chunk", async () => {
      mockFindMany.mockResolvedValueOnce([] as never);

      const chunks: string[] = [];
      for await (const chunk of exportCsvStream("ds-1")) {
        chunks.push(chunk);
      }

      expect(chunks[0]).toBe("instruction,input,output\n");
    });
  });
});
