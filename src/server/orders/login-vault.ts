import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Encrypts the Roblox password of "Via Login" orders (AES-256-GCM). The key is
 * LOGIN_ENCRYPTION_KEY: 32 random bytes as base64 (make one with
 * `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`). Without a valid
 * key, Via Login orders are refused instead of storing a password in the clear. Losing or changing
 * the key makes stored passwords unreadable (only open orders have one, so the harm is small).
 */

function key(): Buffer | null {
  const raw = process.env.LOGIN_ENCRYPTION_KEY?.trim();
  if (!raw) return null;
  const bytes = Buffer.from(raw, "base64");
  return bytes.length === 32 ? bytes : null;
}

export const loginVaultReady = () => key() !== null;

export function sealLogin(password: string): string {
  const k = key();
  if (!k) throw new Error("LOGIN_ENCRYPTION_KEY is missing or not 32 bytes (base64)");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", k, iv);
  const data = Buffer.concat([cipher.update(password, "utf8"), cipher.final()]);
  return ["v1", iv, cipher.getAuthTag(), data]
    .map((part) => (typeof part === "string" ? part : part.toString("base64url")))
    .join(".");
}

/** null when the key is missing / changed or the value was tampered with. */
export function openLogin(secret: string): string | null {
  const k = key();
  const [version, iv, tag, data] = secret.split(".");
  if (!k || version !== "v1" || !iv || !tag || data === undefined) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", k, Buffer.from(iv, "base64url"));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

/** What a "Via Login" order keeps: the password and the buyer's Roblox backup codes. */
export interface LoginDetails {
  password: string;
  backupCodes: string[];
}

export const sealLoginDetails = (details: LoginDetails) =>
  sealLogin(JSON.stringify({ p: details.password, c: details.backupCodes }));

/** Older orders stored the bare password; null when it can't be opened. */
export function openLoginDetails(secret: string): LoginDetails | null {
  const plain = openLogin(secret);
  if (plain === null) return null;
  try {
    const value = JSON.parse(plain) as { p?: unknown; c?: unknown };
    if (typeof value?.p === "string") {
      const codes = Array.isArray(value.c) ? value.c.filter((code): code is string => typeof code === "string") : [];
      return { password: value.p, backupCodes: codes };
    }
  } catch {
    // Not JSON: an order from before backup codes.
  }
  return { password: plain, backupCodes: [] };
}
