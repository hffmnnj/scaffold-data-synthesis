/**
 * Tests for dataset API routes.
 *
 * These tests mock the Prisma client and DB helpers to verify
 * route handler logic in isolation: validation, status guards,
 * and correct HTTP responses.
 */

import type { Dataset, Provider } from "@prisma/client";

// ---------------------------------------------------------------------------
// Mocks — must be declared before imports that reference them
// ---------------------------------------------------------------------------

const mockCreateDataset = jest.fn<Promise<Dataset>, [unknown]>();
const mockGetDataset = jest.fn<Promise<Dataset | null>, [string]>();
const mockListDatasets = jest.fn<Promise<Dataset[]>, [unknown]>();
const mockUpdateDataset = jest.fn<Promise<Dataset>, [string, unknown]>();
const mockDeleteDataset = jest.fn<Promise<void>, [string]>();
const mockLockDataset = jest.fn<Promise<Dataset>, [string]>();
const mockUnlockDataset = jest.fn<Promise<Dataset>, [string]>();
const mockGetProvider = jest.fn<Promise<Provider | null>, [string]>();
const mockEnableWalMode = jest.fn<Promise<void>, []>();
const mockPrisma = {
  provider: { findUnique: jest.fn() },
};

jest.mock("@/lib/db/datasets", () => ({
  createDataset: (data: unknown) => mockCreateDataset(data),
  getDataset: (id: string) => mockGetDataset(id),
  listDatasets: (filters: unknown) => mockListDatasets(filters),
  updateDataset: (id: string, data: unknown) => mockUpdateDataset(id, data),
  deleteDataset: (id: string) => mockDeleteDataset(id),
  lockDataset: (id: string) => mockLockDataset(id),
  unlockDataset: (id: string) => mockUnlockDataset(id),
}));

jest.mock("@/lib/db/providers", () => ({
  getProvider: (...args: unknown[]) => mockGetProvider(args[0] as string),
}));

jest.mock("@/lib/db/client", () => ({
  enableWalMode: () => mockEnableWalMode(),
  prisma: mockPrisma,
}));

// ---------------------------------------------------------------------------
// Imports (after mocks)
// ---------------------------------------------------------------------------

import { GET, POST } from "../route";
import { GET as GET_BY_ID, PUT, DELETE } from "../[id]/route";
import { POST as LOCK } from "../[id]/lock/route";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeDataset(overrides: Partial<Dataset> = {}): Dataset {
  return {
    id: "ds-1",
    name: "test-dataset",
    domain: "Customer support conversations for a SaaS product",
    taskType: "qa",
    format: "jsonl",
    targetSize: 100,
    status: "draft",
    providerId: "prov-1",
    modelId: "gpt-4",
    systemPrompt: null,
    maxTokensPerExample: null,
    maxCostUsd: null,
    concurrency: 3,
    createdAt: new Date("2025-01-01"),
    updatedAt: new Date("2025-01-01"),
    ...overrides,
  };
}

function makeProvider(overrides: Partial<Provider> = {}): Provider {
  return {
    id: "prov-1",
    type: "openai",
    name: "OpenAI",
    status: "connected",
    baseUrl: null,
    modelId: null,
    createdAt: new Date("2025-01-01"),
    updatedAt: new Date("2025-01-01"),
    ...overrides,
  };
}

function jsonRequest(body: unknown): Request {
  return new Request("http://localhost/api/datasets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function putRequest(body: unknown, id = "ds-1"): Request {
  return new Request(`http://localhost/api/datasets/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

beforeEach(() => {
  jest.clearAllMocks();
  mockEnableWalMode.mockResolvedValue(undefined);
  mockPrisma.provider.findUnique.mockResolvedValue(null);
});

describe("GET /api/datasets", () => {
  it("returns a list of datasets", async () => {
    const datasets = [makeDataset()];
    mockListDatasets.mockResolvedValue(datasets);
    mockPrisma.provider.findUnique.mockResolvedValue(makeProvider());

    const request = new Request("http://localhost/api/datasets");
    const response = await GET(request);
    const body = (await response.json()) as { datasets: unknown[] };

    expect(response.status).toBe(200);
    expect(body.datasets).toHaveLength(1);
  });

  it("passes status filter from query params", async () => {
    mockListDatasets.mockResolvedValue([]);

    const request = new Request("http://localhost/api/datasets?status=locked");
    await GET(request);

    expect(mockListDatasets).toHaveBeenCalledWith({ status: "locked" });
  });
});

describe("POST /api/datasets", () => {
  const validPayload = {
    name: "test-dataset",
    domain: "Customer support conversations for a SaaS product",
    taskType: "qa",
    format: "jsonl",
    targetSize: 100,
    providerId: "550e8400-e29b-41d4-a716-446655440000",
    modelId: "gpt-4",
    concurrency: 3,
  };

  it("creates a dataset with valid payload", async () => {
    const created = makeDataset();
    mockCreateDataset.mockResolvedValue(created);

    const response = await POST(jsonRequest(validPayload));
    const body = (await response.json()) as { dataset: Dataset };

    expect(response.status).toBe(201);
    expect(body.dataset.id).toBe("ds-1");
  });

  it("rejects invalid payload with 400", async () => {
    const response = await POST(jsonRequest({ name: "" }));

    expect(response.status).toBe(400);
  });
});

describe("PUT /api/datasets/[id]", () => {
  it("updates a draft dataset", async () => {
    const existing = makeDataset({ status: "draft" });
    mockGetDataset.mockResolvedValue(existing);
    mockUpdateDataset.mockResolvedValue({ ...existing, name: "updated" });

    const response = await PUT(putRequest({ name: "updated" }), {
      params: { id: "ds-1" },
    });

    expect(response.status).toBe(200);
  });

  it("rejects update on locked dataset with 409", async () => {
    mockGetDataset.mockResolvedValue(makeDataset({ status: "locked" }));

    const response = await PUT(putRequest({ name: "updated" }), {
      params: { id: "ds-1" },
    });

    expect(response.status).toBe(409);
  });

  it("rejects update on generating dataset with 409", async () => {
    mockGetDataset.mockResolvedValue(makeDataset({ status: "generating" }));

    const response = await PUT(putRequest({ name: "updated" }), {
      params: { id: "ds-1" },
    });

    expect(response.status).toBe(409);
  });
});

describe("DELETE /api/datasets/[id]", () => {
  it("deletes a draft dataset", async () => {
    mockGetDataset.mockResolvedValue(makeDataset({ status: "draft" }));
    mockDeleteDataset.mockResolvedValue(undefined);

    const request = new Request("http://localhost/api/datasets/ds-1", {
      method: "DELETE",
    });
    const response = await DELETE(request, { params: { id: "ds-1" } });

    expect(response.status).toBe(200);
  });

  it("rejects delete on generating dataset with 409", async () => {
    mockGetDataset.mockResolvedValue(makeDataset({ status: "generating" }));

    const request = new Request("http://localhost/api/datasets/ds-1", {
      method: "DELETE",
    });
    const response = await DELETE(request, { params: { id: "ds-1" } });

    expect(response.status).toBe(409);
  });
});

describe("POST /api/datasets/[id]/lock", () => {
  it("locks a complete draft dataset", async () => {
    const dataset = makeDataset({ status: "draft" });
    mockGetDataset.mockResolvedValue(dataset);
    mockGetProvider.mockResolvedValue(makeProvider({ status: "connected" }));
    mockLockDataset.mockResolvedValue({ ...dataset, status: "locked" });

    const request = new Request("http://localhost/api/datasets/ds-1/lock", {
      method: "POST",
    });
    const response = await LOCK(request, { params: { id: "ds-1" } });
    const body = (await response.json()) as { dataset: Dataset };

    expect(response.status).toBe(200);
    expect(body.dataset.status).toBe("locked");
  });

  it("rejects lock when provider is not connected", async () => {
    mockGetDataset.mockResolvedValue(makeDataset({ status: "draft" }));
    mockGetProvider.mockResolvedValue(
      makeProvider({ status: "disconnected" }),
    );

    const request = new Request("http://localhost/api/datasets/ds-1/lock", {
      method: "POST",
    });
    const response = await LOCK(request, { params: { id: "ds-1" } });

    expect(response.status).toBe(400);
  });

  it("rejects lock on incomplete dataset", async () => {
    mockGetDataset.mockResolvedValue(
      makeDataset({ status: "draft", modelId: "" }),
    );

    const request = new Request("http://localhost/api/datasets/ds-1/lock", {
      method: "POST",
    });
    const response = await LOCK(request, { params: { id: "ds-1" } });

    expect(response.status).toBe(400);
  });
});

describe("GET /api/datasets/[id]", () => {
  it("returns a dataset by id", async () => {
    mockGetDataset.mockResolvedValue(makeDataset());

    const request = new Request("http://localhost/api/datasets/ds-1");
    const response = await GET_BY_ID(request, { params: { id: "ds-1" } });
    const body = (await response.json()) as { dataset: Dataset };

    expect(response.status).toBe(200);
    expect(body.dataset.id).toBe("ds-1");
  });

  it("returns 404 for missing dataset", async () => {
    mockGetDataset.mockResolvedValue(null);

    const request = new Request("http://localhost/api/datasets/missing");
    const response = await GET_BY_ID(request, { params: { id: "missing" } });

    expect(response.status).toBe(404);
  });
});
