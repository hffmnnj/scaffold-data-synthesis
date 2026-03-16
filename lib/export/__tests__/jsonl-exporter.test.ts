import { exportJsonl, exportJsonlStream } from "../jsonl-exporter";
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
  format: "jsonl",
  targetSize: 100,
  status: "complete",
  providerId: "prov-1",
  modelId: "gpt-4",
  systemPrompt: "You are a helpful assistant.",
  maxTokensPerExample: null,
  maxCostUsd: null,
  concurrency: 3,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const MOCK_EXAMPLES = [
  {
    id: "ex-1",
    input: "How do I reset my password?",
    output: "Go to Settings > Security > Reset Password.",
    status: "valid",
    tokensUsed: 50,
    costUsd: 0.001,
    metadata: null,
  },
  {
    id: "ex-2",
    input: "What are your hours?",
    output: "We are open 9am-5pm Monday through Friday.",
    status: "valid",
    tokensUsed: 40,
    costUsd: 0.0008,
    metadata: null,
  },
];

function setupMockExamples(examples: typeof MOCK_EXAMPLES) {
  // Since batch size is 100 and we always have < 100 examples in tests,
  // only one findMany call is needed (length < BATCH_SIZE stops iteration)
  mockFindMany.mockResolvedValueOnce(examples as never);
}

describe("JSONL Exporter", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetDataset.mockResolvedValue(MOCK_DATASET as ReturnType<typeof getDataset> extends Promise<infer T> ? T : never);
  });

  describe("exportJsonl", () => {
    it("produces valid JSONL with correct message roles", async () => {
      setupMockExamples(MOCK_EXAMPLES);

      const result = await exportJsonl("ds-1");
      const lines = result.trim().split("\n");

      expect(lines).toHaveLength(2);

      for (const line of lines) {
        const parsed = JSON.parse(line);
        expect(parsed).toHaveProperty("messages");
        expect(Array.isArray(parsed.messages)).toBe(true);

        const roles = parsed.messages.map((m: { role: string }) => m.role);
        expect(roles[0]).toBe("system");
        expect(roles[1]).toBe("user");
        expect(roles[2]).toBe("assistant");
      }
    });

    it("uses system prompt from dataset", async () => {
      setupMockExamples(MOCK_EXAMPLES.slice(0, 1));

      const result = await exportJsonl("ds-1");
      const firstLine = result.trim().split("\n")[0];
      const parsed = JSON.parse(firstLine);

      expect(parsed.messages[0].content).toBe("You are a helpful assistant.");
    });

    it("uses domain as system message when no systemPrompt", async () => {
      mockGetDataset.mockResolvedValue({
        ...MOCK_DATASET,
        systemPrompt: null,
      } as ReturnType<typeof getDataset> extends Promise<infer T> ? T : never);

      setupMockExamples(MOCK_EXAMPLES.slice(0, 1));

      const result = await exportJsonl("ds-1");
      const firstLine = result.trim().split("\n")[0];
      const parsed = JSON.parse(firstLine);

      expect(parsed.messages[0].content).toBe("Customer support");
    });

    it("maps user and assistant content correctly", async () => {
      setupMockExamples(MOCK_EXAMPLES.slice(0, 1));

      const result = await exportJsonl("ds-1");
      const firstLine = result.trim().split("\n")[0];
      const parsed = JSON.parse(firstLine);

      expect(parsed.messages[1].content).toBe("How do I reset my password?");
      expect(parsed.messages[2].content).toBe(
        "Go to Settings > Security > Reset Password.",
      );
    });

    it("throws when dataset not found", async () => {
      mockGetDataset.mockResolvedValue(null);

      await expect(exportJsonl("nonexistent")).rejects.toThrow(
        "Dataset not found",
      );
    });

    it("each line is valid JSON", async () => {
      setupMockExamples(MOCK_EXAMPLES);

      const result = await exportJsonl("ds-1");
      const lines = result.trim().split("\n");

      for (const line of lines) {
        expect(() => JSON.parse(line)).not.toThrow();
      }
    });
  });

  describe("exportJsonlStream", () => {
    it("yields one line per example", async () => {
      setupMockExamples(MOCK_EXAMPLES);

      const lines: string[] = [];
      for await (const line of exportJsonlStream("ds-1")) {
        lines.push(line);
      }

      expect(lines).toHaveLength(2);
      expect(lines[0].endsWith("\n")).toBe(true);
      expect(lines[1].endsWith("\n")).toBe(true);
    });

    it("filters invalid and duplicate examples by default", async () => {
      setupMockExamples(MOCK_EXAMPLES);

      for await (const _ of exportJsonlStream("ds-1")) {
        // consume
      }

      const callArgs = mockFindMany.mock.calls[0][0];
      expect(callArgs?.where).toEqual(
        expect.objectContaining({
          status: { notIn: ["invalid", "duplicate"] },
        }),
      );
    });
  });
});
