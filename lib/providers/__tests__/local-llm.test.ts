import { listModels, testConnection } from "@/lib/providers/local-llm";

describe("local llm provider adapter", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("lists local models", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [{ id: "llama3" }, { id: "mistral" }],
      }),
    }) as unknown as typeof fetch;

    const models = await listModels("http://localhost:11434");
    expect(models).toEqual([
      { id: "llama3", name: "llama3" },
      { id: "mistral", name: "mistral" },
    ]);
  });

  it("tests local connection", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true }) as unknown as typeof fetch;

    await expect(testConnection("http://localhost:11434")).resolves.toBeUndefined();
  });
});
