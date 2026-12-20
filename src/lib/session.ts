import { randomBytes, createHash } from "crypto";

/**
 * Opaque session token = 32 random bytes hex-encoded (64 chars, 256 bits).
 * Raw token is stored ONLY in the httpOnly cookie. The DB stores its SHA-256.
 */
export function generateSessionToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashSessionToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}
