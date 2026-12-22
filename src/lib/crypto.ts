/**
 * Browser & Node-compatible Cryptography Helpers (Web Crypto API)
 * - Uses PBKDF2-SHA256 with 120,000 iterations and a unique 16-byte CSPRNG salt per user.
 * - Uses constant-time byte comparison to prevent timing side-channels.
 * - In production (WordPress / Next.js backend), replace with server-side Argon2id or bcrypt.
 */

const PBKDF2_ITERATIONS = 120_000;
const SALT_BYTES = 16;
const DERIVED_KEY_BITS = 256;
const HASH_PREFIX = 'pbkdf2';

function getCrypto(): Crypto {
  if (typeof globalThis !== 'undefined' && globalThis.crypto) {
    return globalThis.crypto;
  }
  throw new Error('Web Crypto API is not available in this runtime.');
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0) {
    return new Uint8Array();
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function isPasswordHashed(value: string): boolean {
  return /^pbkdf2\$\d+\$[0-9a-f]{32}\$[0-9a-f]{64}$/i.test(value);
}

export function generateSecureId(prefix = 'id'): string {
  const cryptoObj = getCrypto();
  if (typeof cryptoObj.randomUUID === 'function') {
    return `${prefix}-${cryptoObj.randomUUID()}`;
  }
  const bytes = new Uint8Array(12);
  cryptoObj.getRandomValues(bytes);
  return `${prefix}-${bytesToHex(bytes)}`;
}

export function generateSecureCode(alphabet: string, length: number): string {
  const cryptoObj = getCrypto();
  const out: string[] = [];
  const randomValues = new Uint32Array(length);
  cryptoObj.getRandomValues(randomValues);
  for (let i = 0; i < length; i += 1) {
    out.push(alphabet[randomValues[i] % alphabet.length]);
  }
  return out.join('');
}

async function derivePbkdf2(
  password: string,
  salt: Uint8Array,
  iterations: number,
): Promise<Uint8Array> {
  const cryptoObj = getCrypto();
  const encoder = new TextEncoder();
  const keyMaterial = await cryptoObj.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derived = await cryptoObj.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    DERIVED_KEY_BITS,
  );
  return new Uint8Array(derived);
}

export async function hashPassword(password: string): Promise<string> {
  const cryptoObj = getCrypto();
  const salt = new Uint8Array(SALT_BYTES);
  cryptoObj.getRandomValues(salt);
  const derived = await derivePbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `${HASH_PREFIX}$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(derived)}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!password || !isPasswordHashed(storedHash)) {
    return false;
  }
  const parts = storedHash.split('$');
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 10_000 || iterations > 1_000_000) {
    return false;
  }
  const salt = hexToBytes(parts[2]);
  const expected = hexToBytes(parts[3]);
  const derived = await derivePbkdf2(password, salt, iterations);
  return constantTimeEqual(derived, expected);
}
