import { promises as fs } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { EncryptedFileStorage } from "../encrypted-file-storage";

describe("EncryptedFileStorage", () => {
  let baseDir: string;
  let tokenFilePath: string;
  let keyFilePath: string;

  beforeEach(async () => {
    baseDir = await fs.mkdtemp(join(tmpdir(), "scaffold-storage-test-"));
    tokenFilePath = join(baseDir, "tokens.enc");
    keyFilePath = join(baseDir, "key");
  });

  afterEach(async () => {
    await fs.rm(baseDir, { recursive: true, force: true });
  });

  it("round-trips a stored value", async () => {
    const storage = new EncryptedFileStorage({ tokenFilePath, keyFilePath });

    await storage.set("openai", "default", "token-value");
    const loaded = await storage.get("openai", "default");

    expect(loaded).toBe("token-value");
  });

  it("writes encrypted content instead of plaintext", async () => {
    const storage = new EncryptedFileStorage({ tokenFilePath, keyFilePath });

    await storage.set("anthropic", "primary", "super-secret-value");

    const raw = await fs.readFile(tokenFilePath, "utf8");

    expect(raw).not.toContain("super-secret-value");
    expect(raw).not.toContain("anthropic");
    expect(raw).not.toContain("primary");
  });

  it("removes an entry on delete", async () => {
    const storage = new EncryptedFileStorage({ tokenFilePath, keyFilePath });

    await storage.set("provider", "acct", "value");
    await storage.delete("provider", "acct");

    const loaded = await storage.get("provider", "acct");
    expect(loaded).toBeNull();
  });

  it("lists accounts for a service", async () => {
    const storage = new EncryptedFileStorage({ tokenFilePath, keyFilePath });

    await storage.set("service-a", "acct-1", "v1");
    await storage.set("service-a", "acct-2", "v2");
    await storage.set("service-b", "acct-3", "v3");

    const accounts = await storage.list("service-a");

    expect(accounts.sort()).toEqual(["acct-1", "acct-2"]);
  });
});
