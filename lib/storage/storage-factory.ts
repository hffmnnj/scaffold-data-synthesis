import { EncryptedFileStorage } from "./encrypted-file-storage";
import { KeytarStorage } from "./keytar-storage";
import { TokenStorage } from "./types";

let instance: TokenStorage | null = null;

export async function getTokenStorage(): Promise<TokenStorage> {
  if (instance) {
    return instance;
  }

  const keytar = new KeytarStorage();
  if (await keytar.isAvailable()) {
    instance = keytar;
    return instance;
  }

  const file = new EncryptedFileStorage();
  instance = file;
  return instance;
}

export function resetTokenStorageFactoryForTests(): void {
  instance = null;
}
