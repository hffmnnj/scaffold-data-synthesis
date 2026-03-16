import { CreateDatasetSchema, ExportFormatSchema } from "@/lib/schemas/dataset";
import { ConnectProviderSchema } from "@/lib/schemas/provider";

describe("schema validation", () => {
  test("CreateDatasetSchema validates correct input", () => {
    const result = CreateDatasetSchema.safeParse({
      name: "Support Ticket Classifier",
      domain: "Classify customer support tickets into billing, technical, or account categories.",
      taskType: "classification",
      format: "jsonl",
      targetSize: 100,
      providerId: "550e8400-e29b-41d4-a716-446655440000",
      modelId: "gpt-4o-mini",
      concurrency: 3,
    });

    expect(result.success).toBe(true);
  });

  test("CreateDatasetSchema rejects invalid input", () => {
    const result = CreateDatasetSchema.safeParse({
      name: "Bad",
      domain: "too short",
      taskType: "qa",
      format: "jsonl",
      targetSize: 5,
      providerId: "550e8400-e29b-41d4-a716-446655440000",
      modelId: "model",
      concurrency: 3,
    });

    expect(result.success).toBe(false);
  });

  test("ExportFormatSchema rejects unknown format", () => {
    const result = ExportFormatSchema.safeParse("xml");
    expect(result.success).toBe(false);
  });

  test("ConnectProviderSchema validates provider connect payload", () => {
    const valid = ConnectProviderSchema.safeParse({
      type: "openai",
      apiKey: "sk-test-key",
    });

    const invalid = ConnectProviderSchema.safeParse({
      type: "ollama",
      baseUrl: "not-a-url",
    });

    expect(valid.success).toBe(true);
    expect(invalid.success).toBe(false);
  });
});
