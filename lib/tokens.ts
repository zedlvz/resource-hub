import { randomBytes, timingSafeEqual } from "crypto";

export type TokenPurpose = "verify" | "reset";

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

export function createToken(purpose: TokenPurpose): string {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  return `${purpose}:${expiresAt}:${randomBytes(24).toString("hex")}`;
}

export function verifyToken(stored: string | null | undefined, expected: string): boolean {
  if (!stored || stored.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(stored), Buffer.from(expected));
}

export function parseToken(token: string, purpose: TokenPurpose): boolean {
  const parts = token.split(":");
  if (parts.length !== 3 || parts[0] !== purpose) return false;
  const expiresAt = Number(parts[1]);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;
  return /^[a-f0-9]{48}$/.test(parts[2]);
}
