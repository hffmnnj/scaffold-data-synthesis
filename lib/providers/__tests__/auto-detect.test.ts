import { detectLocalProviders } from "@/lib/providers/auto-detect";

jest.mock("@/lib/providers/local-llm", () => ({
  listModels: jest.fn(),
}));

const mockedListModels = jest.requireMock("@/lib/providers/local-llm") as {
  listModels: jest.Mock;
};

describe("auto detect local providers", () => {
  afterEach(() => {
    mockedListModels.listModels.mockReset();
  });

  it("returns availability for ollama and lmstudio", async () => {
    mockedListModels.listModels
      .mockResolvedValueOnce([{ id: "llama3", name: "llama3" }])
      .mockRejectedValueOnce(new Error("offline"));

    const result = await detectLocalProviders();

    expect(result.ollama?.available).toBe(true);
    expect(result.ollama?.models).toEqual(["llama3"]);
    expect(result.lmstudio?.available).toBe(false);
  });
});
