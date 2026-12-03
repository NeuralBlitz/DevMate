/** Cryptographically secure, shell-free password generation for DevMate. */
import { randomBytes } from "node:crypto";

export class PasswordGenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PasswordGenerationError";
  }
}

export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 256;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/** Reject junk/partial numbers and sizes that would be weak or unwieldy. */
export function parsePasswordLength(raw: string | undefined): number {
  if (raw === undefined) return 16;
  if (!/^[1-9]\d{0,3}$/.test(raw)) {
    throw new PasswordGenerationError("Password length must be an integer from 12 to 256");
  }
  const length = Number(raw);
  if (!Number.isSafeInteger(length) || length < MIN_PASSWORD_LENGTH ||
      length > MAX_PASSWORD_LENGTH) {
    throw new PasswordGenerationError("Password length must be an integer from 12 to 256");
  }
  return length;
}

/**
 * Use 6 random bits per output symbol. ALPHABET has exactly 64 entries,
 * so indexing with byte & 63 is uniform without modulo bias.
 * Never fall back to Math.random or an external shell command.
 */
export function generatePassword(length = 16): string {
  if (!Number.isSafeInteger(length) || length < MIN_PASSWORD_LENGTH ||
      length > MAX_PASSWORD_LENGTH) {
    throw new PasswordGenerationError("Password length must be an integer from 12 to 256");
  }
  const bytes = randomBytes(length);
  let value = "";
  for (let i = 0; i < length; i++) {
    value += ALPHABET[bytes[i] & 63];
  }
  return value;
}
