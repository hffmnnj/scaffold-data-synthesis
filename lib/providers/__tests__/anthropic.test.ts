import { listModels, testConnection } from "@/lib/providers/anthropic";

describe("anthropic provider adapter", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("testConnection succeeds with a valid mocked response", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true }) as unknown as typeof fetch;

    await expect(testConnection("valid-key")).resolves.toBeUndefined();
  });

  it("testConnection fails when Anthropic returns unauthorized", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401 }) as unknown as typeof fetch;

    await expect(testConnection("bad-key")).rejects.toThrow(
      "Anthropic authentication failed",
    );
  });

  it("listModels maps provider model response", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [{ id: "claude-3-5-haiku", display_name: "Claude Haiku", context_window: 200000 }],
      }),
    }) as unknown as typeof fetch;

    const models = await listModels("valid-key");
    expect(models).toEqual([
      { id: "claude-3-5-haiku", name: "Claude Haiku", contextLength: 200000 },
    ]);
  });
});
