import { createHash, randomBytes } from "node:crypto";

function toBase64Url(value: Buffer): string {
  return value
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function generateCodeVerifier(): string {
  return toBase64Url(randomBytes(32));
}

export function generateCodeChallenge(verifier: string): string {
  const digest = createHash("sha256").update(verifier).digest();
  return toBase64Url(digest);
}

export function generateState(): string {
  return randomBytes(16).toString("hex");
}
