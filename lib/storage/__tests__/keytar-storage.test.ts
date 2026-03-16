type MockedKeytar = {
  getPassword: jest.Mock<Promise<string | null>, [string, string]>;
  setPassword: jest.Mock<Promise<void>, [string, string, string]>;
  deletePassword: jest.Mock<Promise<boolean>, [string, string]>;
  findCredentials: jest.Mock<Promise<Array<{ account: string; password: string }>>, [string]>;
};

function buildMockedKeytar(): MockedKeytar {
  return {
    getPassword: jest.fn<Promise<string | null>, [string, string]>(),
    setPassword: jest.fn<Promise<void>, [string, string, string]>(),
    deletePassword: jest.fn<Promise<boolean>, [string, string]>(),
    findCredentials: jest.fn<Promise<Array<{ account: string; password: string }>>, [string]>(),
  };
}

describe("KeytarStorage", () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it("returns null when credential is not found", async () => {
    const mockedKeytar = buildMockedKeytar();
    mockedKeytar.getPassword.mockResolvedValueOnce(null);
    mockedKeytar.findCredentials.mockResolvedValue([]);

    jest.doMock("keytar", () => mockedKeytar);

    const { KeytarStorage } = require("../keytar-storage") as {
      KeytarStorage: new () => {
        get(service: string, account: string): Promise<string | null>;
      };
    };

    const storage = new KeytarStorage();
    const result = await storage.get("svc", "acct");

    expect(result).toBeNull();
  });

  it("stores value using keytar", async () => {
    const mockedKeytar = buildMockedKeytar();
    mockedKeytar.setPassword.mockResolvedValueOnce();
    mockedKeytar.findCredentials.mockResolvedValue([]);

    jest.doMock("keytar", () => mockedKeytar);

    const { KeytarStorage } = require("../keytar-storage") as {
      KeytarStorage: new () => {
        set(service: string, account: string, value: string): Promise<void>;
      };
    };

    const storage = new KeytarStorage();
    await storage.set("svc", "acct", "secret");

    expect(mockedKeytar.setPassword).toHaveBeenCalledWith("svc", "acct", "secret");
  });

  it("deletes value using keytar", async () => {
    const mockedKeytar = buildMockedKeytar();
    mockedKeytar.deletePassword.mockResolvedValueOnce(true);
    mockedKeytar.findCredentials.mockResolvedValue([]);

    jest.doMock("keytar", () => mockedKeytar);

    const { KeytarStorage } = require("../keytar-storage") as {
      KeytarStorage: new () => {
        delete(service: string, account: string): Promise<void>;
      };
    };

    const storage = new KeytarStorage();
    await storage.delete("svc", "acct");

    expect(mockedKeytar.deletePassword).toHaveBeenCalledWith("svc", "acct");
  });

  it("returns false for isAvailable when keytar import fails", async () => {
    jest.doMock("keytar", () => {
      throw new Error("native binding failed");
    });

    const { KeytarStorage } = require("../keytar-storage") as {
      KeytarStorage: new () => {
        isAvailable(): Promise<boolean>;
      };
    };

    const storage = new KeytarStorage();
    await expect(storage.isAvailable()).resolves.toBe(false);
  });
});
