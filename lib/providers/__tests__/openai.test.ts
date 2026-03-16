import { listModels, testConnection } from "@/lib/providers/openai";

describe("openai provider adapter", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("testConnection succeeds with valid key response", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true }) as unknown as typeof fetch;

    await expect(testConnection("valid-key")).resolves.toBeUndefined();
  });

  it("testConnection fails with unauthorized response", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401 }) as unknown as typeof fetch;

    await expect(testConnection("bad-key")).rejects.toThrow("OpenAI authentication failed");
  });

  it("listModels returns only supported model ids", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [{ id: "gpt-4o" }, { id: "gpt-4o-mini" }, { id: "text-embedding-3-large" }],
      }),
    }) as unknown as typeof fetch;

    const models = await listModels("valid-key");
    expect(models).toEqual([
      { id: "gpt-4o", name: "gpt-4o" },
      { id: "gpt-4o-mini", name: "gpt-4o-mini" },
    ]);
  });
});
