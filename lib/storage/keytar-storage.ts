import { TokenStorage } from "./types";

interface KeytarCredential {
  account: string;
  password: string;
}

interface KeytarModule {
  getPassword(service: string, account: string): Promise<string | null>;
  setPassword(service: string, account: string, password: string): Promise<void>;
  deletePassword(service: string, account: string): Promise<boolean>;
  findCredentials(service: string): Promise<KeytarCredential[]>;
}

function loadKeytarModule(): KeytarModule {
  const dynamicRequire = eval("require") as (id: string) => unknown;

  return dynamicRequire("keytar") as KeytarModule;
}

export class KeytarStorage implements TokenStorage {
  private readonly keytarModule: KeytarModule | null;

  public constructor() {
    try {
      this.keytarModule = loadKeytarModule();
    } catch {
      this.keytarModule = null;
    }
  }

  public async get(service: string, account: string): Promise<string | null> {
    if (!this.keytarModule) {
      return null;
    }

    try {
      return await this.keytarModule.getPassword(service, account);
    } catch {
      return null;
    }
  }

  public async set(service: string, account: string, value: string): Promise<void> {
    if (!this.keytarModule) {
      throw new Error("keytar is not available");
    }

    try {
      await this.keytarModule.setPassword(service, account, value);
    } catch {
      throw new Error("failed to store credential in keychain");
    }
  }

  public async delete(service: string, account: string): Promise<void> {
    if (!this.keytarModule) {
      return;
    }

    try {
      await this.keytarModule.deletePassword(service, account);
    } catch {
      throw new Error("failed to delete credential from keychain");
    }
  }

  public async list(service: string): Promise<string[]> {
    if (!this.keytarModule) {
      return [];
    }

    try {
      const credentials = await this.keytarModule.findCredentials(service);
      return credentials.map((credential) => credential.account);
    } catch {
      return [];
    }
  }

  public async isAvailable(): Promise<boolean> {
    if (!this.keytarModule) {
      return false;
    }

    try {
      await this.keytarModule.findCredentials("__scaffold_storage_probe__");
      return true;
    } catch {
      return false;
    }
  }
}
