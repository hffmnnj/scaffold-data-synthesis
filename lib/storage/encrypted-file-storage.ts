import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import { dirname, join } from "node:path";
import { homedir } from "node:os";

import { TokenStorage } from "./types";

interface EncryptedFileStorageOptions {
  tokenFilePath?: string;
  keyFilePath?: string;
}

interface EncryptedPayload {
  iv: string;
  tag: string;
  data: string;
}

type StorageRecord = Record<string, Record<string, string>>;

function defaultTokenFilePath(): string {
  return join(homedir(), ".scaffold", "tokens.enc");
}

function defaultKeyFilePath(): string {
  return join(homedir(), ".scaffold", "key");
}

function normalizePath(pathValue: string): string {
  if (pathValue.startsWith("~/")) {
    return join(homedir(), pathValue.slice(2));
  }

  return pathValue;
}

function deriveKeyFromEnvironmentValue(envValue: string): Buffer {
  return createHash("sha256").update(envValue, "utf8").digest();
}

function encrypt(plaintext: string, key: Buffer): EncryptedPayload {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64"),
  };
}

function decrypt(payload: EncryptedPayload, key: Buffer): string {
  const iv = Buffer.from(payload.iv, "base64");
  const tag = Buffer.from(payload.tag, "base64");
  const encryptedData = Buffer.from(payload.data, "base64");

  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([decipher.update(encryptedData), decipher.final()]);
  return decrypted.toString("utf8");
}

export class EncryptedFileStorage implements TokenStorage {
  private readonly tokenFilePath: string;
  private readonly keyFilePath: string;
  private keyPromise: Promise<Buffer> | null;

  public constructor(options: EncryptedFileStorageOptions = {}) {
    this.tokenFilePath = normalizePath(options.tokenFilePath ?? defaultTokenFilePath());
    this.keyFilePath = normalizePath(options.keyFilePath ?? defaultKeyFilePath());
    this.keyPromise = null;
  }

  public async get(service: string, account: string): Promise<string | null> {
    const data = await this.readStorageData();
    return data[service]?.[account] ?? null;
  }

  public async set(service: string, account: string, value: string): Promise<void> {
    const data = await this.readStorageData();

    if (!data[service]) {
      data[service] = {};
    }

    data[service][account] = value;
    await this.writeStorageData(data);
  }

  public async delete(service: string, account: string): Promise<void> {
    const data = await this.readStorageData();
    const serviceData = data[service];

    if (!serviceData || !(account in serviceData)) {
      return;
    }

    delete serviceData[account];
    if (Object.keys(serviceData).length === 0) {
      delete data[service];
    }

    await this.writeStorageData(data);
  }

  public async list(service: string): Promise<string[]> {
    const data = await this.readStorageData();
    return Object.keys(data[service] ?? {});
  }

  public async isAvailable(): Promise<boolean> {
    return true;
  }

  private async getOrCreateKey(): Promise<Buffer> {
    if (!this.keyPromise) {
      this.keyPromise = this.resolveKey();
    }

    return this.keyPromise;
  }

  private async resolveKey(): Promise<Buffer> {
    const envKey = process.env.SCAFFOLD_ENCRYPTION_KEY;
    if (envKey && envKey.length > 0) {
      return deriveKeyFromEnvironmentValue(envKey);
    }

    await this.ensureStorageDirectoryExists();

    try {
      const existing = await fs.readFile(this.keyFilePath, "utf8");
      const decoded = Buffer.from(existing.trim(), "base64");

      if (decoded.length === 32) {
        return decoded;
      }
    } catch {
      // Ignore and generate a new key.
    }

    const generated = randomBytes(32);
    const encoded = generated.toString("base64");

    await fs.writeFile(this.keyFilePath, encoded, { encoding: "utf8", mode: 0o600 });

    return generated;
  }

  private async readStorageData(): Promise<StorageRecord> {
    const key = await this.getOrCreateKey();

    try {
      const encryptedFile = await fs.readFile(this.tokenFilePath, "utf8");
      const payload = JSON.parse(encryptedFile) as EncryptedPayload;
      const plaintext = decrypt(payload, key);

      return JSON.parse(plaintext) as StorageRecord;
    } catch {
      return {};
    }
  }

  private async writeStorageData(data: StorageRecord): Promise<void> {
    const key = await this.getOrCreateKey();
    await this.ensureStorageDirectoryExists();

    const plaintext = JSON.stringify(data);
    const payload = encrypt(plaintext, key);

    await fs.writeFile(this.tokenFilePath, JSON.stringify(payload), {
      encoding: "utf8",
      mode: 0o600,
    });
  }

  private async ensureStorageDirectoryExists(): Promise<void> {
    await fs.mkdir(dirname(this.tokenFilePath), { recursive: true, mode: 0o700 });
    await fs.mkdir(dirname(this.keyFilePath), { recursive: true, mode: 0o700 });
  }
}
