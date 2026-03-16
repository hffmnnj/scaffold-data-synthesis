export interface TokenStorage {
  get(service: string, account: string): Promise<string | null>;
  set(service: string, account: string, value: string): Promise<void>;
  delete(service: string, account: string): Promise<void>;
  list(service: string): Promise<string[]>;
  isAvailable(): Promise<boolean>;
}

export interface StorageEntry {
  service: string;
  account: string;
}
