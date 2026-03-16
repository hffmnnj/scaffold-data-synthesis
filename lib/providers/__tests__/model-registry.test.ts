jest.mock("@/lib/db/client", () => ({
  prisma: {
    provider: {
      findUnique: jest.fn(),
    },
  },
}));

jest.mock("@/lib/storage/storage-factory", () => ({
  getTokenStorage: jest.fn(),
}));

jest.mock("@/lib/providers/anthropic", () => ({
  listModels: jest.fn(),
}));

jest.mock("@/lib/providers/openai", () => ({
  listModels: jest.fn(),
}));

jest.mock("@/lib/providers/local-llm", () => ({
  listModels: jest.fn(),
}));

import { listModels, refreshModels } from "@/lib/providers/model-registry";

const { prisma } = jest.requireMock("@/lib/db/client") as {
  prisma: { provider: { findUnique: jest.Mock } };
};
const { getTokenStorage } = jest.requireMock("@/lib/storage/storage-factory") as {
  getTokenStorage: jest.Mock;
};
const { listModels: listAnthropic } = jest.requireMock("@/lib/providers/anthropic") as {
  listModels: jest.Mock;
};
const { listModels: listOpenAi } = jest.requireMock("@/lib/providers/openai") as {
  listModels: jest.Mock;
};
const { listModels: listLocal } = jest.requireMock("@/lib/providers/local-llm") as {
  listModels: jest.Mock;
};

describe("model registry", () => {
  beforeEach(() => {
    prisma.provider.findUnique.mockReset();
    getTokenStorage.mockReset();
    listAnthropic.mockReset();
    listOpenAi.mockReset();
    listLocal.mockReset();
  });

  it("routes anthropic model fetch through token storage", async () => {
    prisma.provider.findUnique.mockResolvedValue({ id: "p1", type: "anthropic" });
    getTokenStorage.mockResolvedValue({
      get: jest.fn().mockResolvedValue("secret"),
    });
    listAnthropic.mockResolvedValue([{ id: "claude", name: "claude" }]);

    const models = await refreshModels("p1");

    expect(models).toEqual([{ id: "claude", name: "claude" }]);
    expect(listAnthropic).toHaveBeenCalled();
  });

  it("returns [] on unknown provider", async () => {
    prisma.provider.findUnique.mockResolvedValue(null);
    const models = await listModels("missing");
    expect(models).toEqual([]);
  });

  it("routes local provider model fetch by baseUrl", async () => {
    prisma.provider.findUnique.mockResolvedValue({
      id: "p2",
      type: "ollama",
      baseUrl: "http://localhost:11434",
    });
    listLocal.mockResolvedValue([{ id: "llama3", name: "llama3" }]);

    const models = await refreshModels("p2");
    expect(models).toEqual([{ id: "llama3", name: "llama3" }]);
    expect(listLocal).toHaveBeenCalledWith("http://localhost:11434");
  });

  it("routes openai model fetch through openai token", async () => {
    prisma.provider.findUnique.mockResolvedValue({ id: "p3", type: "openai" });
    getTokenStorage.mockResolvedValue({
      get: jest
        .fn()
        .mockResolvedValueOnce("openai-key")
        .mockResolvedValueOnce("openai-key"),
    });
    listOpenAi.mockResolvedValue([{ id: "gpt-4o", name: "gpt-4o" }]);

    const models = await refreshModels("p3");
    expect(models).toEqual([{ id: "gpt-4o", name: "gpt-4o" }]);
    expect(listOpenAi).toHaveBeenCalled();
  });
});
