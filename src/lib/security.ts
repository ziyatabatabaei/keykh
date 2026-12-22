/**
 * Shared client-side security & input hygiene helpers.
 * Mirrors server-side checks in `wordpress-plugin/keykhalie-core/includes/class-kk-security.php`.
 */

const BLOCKED_DEFAULT_IDENTIFIERS = new Set([
  'admin',
  'administrator',
  'root',
  'superadmin',
  'superuser',
  'manager',
  'owner',
  'demo',
  'test',
  'testing',
  'user',
  'guest',
  'support',
  'keykhalie',
]);

const BLOCKED_WEAK_PASSWORDS = new Set([
  'demo',
  'admin',
  'admin123',
  'root',
  'test',
  'test123',
  'manager',
  'password',
  'password123',
  'qwerty',
  'qwerty123',
  '1234',
  '12345',
  '123456',
  '1234567',
  '12345678',
  '123456789',
  '00000000',
  '11111111',
]);

const DANGEROUS_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Strictly validates link href attributes to prevent `javascript:`, `data:`, `vbscript:`,
 * and protocol-relative open redirects (`//evil.example`).
 */
export function sanitizeSafeHref(href?: string | null): string {
  if (typeof href !== 'string') return '#';
  const trimmed = href.trim();
  if (!trimmed) return '#';
  if (trimmed.startsWith('#')) return trimmed;
  if (trimmed.startsWith('/')) {
    return trimmed.startsWith('//') ? '#' : trimmed;
  }
  if (/^(https:|mailto:|tel:)/i.test(trimmed)) {
    return trimmed;
  }
  return '#';
}

/** True if the supplied login identifier is a bare default/predictable username. */
export function isBlockedDefaultIdentifier(identifier: string): boolean {
  const normalized = identifier.trim().toLowerCase();
  if (!normalized) return false;
  return BLOCKED_DEFAULT_IDENTIFIERS.has(normalized);
}

/** True if a password matches trivial/default credentials that must never be accepted. */
export function isWeakOrDefaultPassword(password: string): boolean {
  const normalized = password.trim().toLowerCase();
  if (!normalized) return true;
  if (BLOCKED_WEAK_PASSWORDS.has(normalized)) return true;
  return /^(.)\1{5,}$/.test(normalized);
}

/** Recursively strips prototype-pollution keys from untrusted JSON parsed out of storage. */
export function stripDangerousKeys<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => stripDangerousKeys(item)) as unknown as T;
  }
  if (input !== null && typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      if (DANGEROUS_OBJECT_KEYS.has(key)) continue;
      out[key] = stripDangerousKeys(val);
    }
    return out as T;
  }
  return input;
}
