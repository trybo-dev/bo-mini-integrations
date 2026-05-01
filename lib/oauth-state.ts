import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import type { ProviderKey } from "@/lib/providers";

const VERSION = 0x01;
const STATE_TTL_MS = 10 * 60 * 1000;

export interface StatePayload {
  userId: string;
  provider: ProviderKey;
  codeVerifier: string;
  expiresAt: number;
}

function deriveKey(): Buffer {
  const secret = process.env.STATE_SECRET;
  if (!secret) throw new Error("STATE_SECRET is not set");
  const key = Buffer.from(secret, "base64");
  if (key.length !== 32) throw new Error("STATE_SECRET must decode to 32 bytes");
  return key;
}

export function encryptState(input: Omit<StatePayload, "expiresAt">): string {
  const payload: StatePayload = { ...input, expiresAt: Date.now() + STATE_TTL_MS };
  const key = deriveKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(payload), "utf8");
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  const envelope = Buffer.concat([Buffer.from([VERSION]), iv, authTag, ciphertext]);
  return envelope.toString("base64url");
}

export function decryptState(token: string): StatePayload {
  const buf = Buffer.from(token, "base64url");
  if (buf.length < 1 + 12 + 16) throw new Error("state too short");
  if (buf[0] !== VERSION) throw new Error("unsupported state version");
  const iv = buf.subarray(1, 13);
  const authTag = buf.subarray(13, 29);
  const ciphertext = buf.subarray(29);
  const key = deriveKey();
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  const payload = JSON.parse(plaintext.toString("utf8")) as StatePayload;
  if (typeof payload.expiresAt !== "number" || payload.expiresAt < Date.now()) {
    throw new Error("state expired");
  }
  return payload;
}

export function generateCodeVerifier(): string {
  return randomBytes(32).toString("base64url");
}

export async function codeChallengeFromVerifier(verifier: string): Promise<string> {
  const { createHash } = await import("node:crypto");
  return createHash("sha256").update(verifier).digest("base64url");
}
