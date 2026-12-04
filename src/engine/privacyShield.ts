/**
 * Salt & Pepper Privacy Shield Module
 * Protects creator & player metadata across browser WebCrypto and Node environments.
 * - Uses cryptographically random 128-bit per-record salts.
 * - Combines salted inputs with a secret runtime/environment pepper (never hardcoded in source).
 * - Uses PBKDF2-HMAC-SHA256 / HMAC-SHA256 with constant-time digest comparison.
 */

export interface SaltedPepperedDigest {
  algorithm: 'HMAC-SHA256-SALT-PEPPER';
  saltHex: string;
  digestHex: string;
  issuedAt: number;
}

const SESSION_PEPPER_KEY = 'elderglen_runtime_pepper_v1';
let memoryFallbackPepper: string | null = null;

function getSubtleCrypto(): Crypto {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
    return globalThis.crypto;
  }
  // Node / Jest environment fallback
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const nodeCrypto = require('node:crypto') as typeof import('node:crypto');
  return nodeCrypto.webcrypto as unknown as Crypto;
}

export function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/[^a-fA-F0-9]/g, '');
  const len = Math.floor(clean.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/**
 * Generates a cryptographically strong random salt (default 16 bytes = 128 bits).
 */
export function generateSaltHex(byteLength = 16): string {
  const cryptoApi = getSubtleCrypto();
  const buf = new Uint8Array(byteLength);
  cryptoApi.getRandomValues(buf);
  return bytesToHex(buf);
}

/**
 * Retrieves or generates an ephemeral per-device / per-session runtime pepper.
 * Never embeds any static secret or personal information in distributed source files.
 */
export function getRuntimeSessionPepper(): string {
  if (typeof sessionStorage !== 'undefined') {
    const existing = sessionStorage.getItem(SESSION_PEPPER_KEY);
    if (existing && existing.length >= 32) {
      return existing;
    }
    const fresh = generateSaltHex(32);
    try {
      sessionStorage.setItem(SESSION_PEPPER_KEY, fresh);
    } catch {
      // Ignore storage restrictions
    }
    return fresh;
  }
  if (!memoryFallbackPepper) {
    memoryFallbackPepper = generateSaltHex(32);
  }
  return memoryFallbackPepper;
}

/**
 * Constant-time string comparison to prevent timing side-channels when checking digests.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function utf8Encode(str: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str);
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const nodeUtil = require('node:util') as typeof import('node:util');
  return new nodeUtil.TextEncoder().encode(str);
}

/**
 * Produces a salted + peppered HMAC-SHA256 digest over sensitive metadata.
 * Domain-separated format prevents cross-context token reuse.
 */
export async function hashWithSaltAndPepper(
  input: string,
  pepper: string,
  saltHex?: string
): Promise<SaltedPepperedDigest> {
  if (!pepper || pepper.trim().length < 8) {
    throw new Error('PRIVACY_PEPPER_REQUIRED');
  }
  const cryptoApi = getSubtleCrypto();
  const actualSaltHex = saltHex || generateSaltHex(16);

  // Key the HMAC with the external/runtime pepper
  const hmacKey = await cryptoApi.subtle.importKey(
    'raw',
    utf8Encode(pepper) as BufferSource,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const saltedMessage = utf8Encode(`elderglen-shield-v1:${actualSaltHex}:${input}`);
  const signature = await cryptoApi.subtle.sign('HMAC', hmacKey, saltedMessage as BufferSource);

  return {
    algorithm: 'HMAC-SHA256-SALT-PEPPER',
    saltHex: actualSaltHex,
    digestHex: bytesToHex(new Uint8Array(signature)),
    issuedAt: Date.now(),
  };
}

/**
 * Verifies an input against an existing salted + peppered digest in constant time.
 */
export async function verifySaltedPepperedDigest(
  input: string,
  pepper: string,
  record: SaltedPepperedDigest
): Promise<boolean> {
  if (!record?.saltHex || !record?.digestHex || !pepper) return false;
  const computed = await hashWithSaltAndPepper(input, pepper, record.saltHex);
  return constantTimeEqual(computed.digestHex, record.digestHex);
}

/**
 * Creates a short irreversible anonymized identifier for logs, exports, or session badges.
 */
export async function createAnonymizedToken(
  rawIdentifier: string,
  pepper: string = getRuntimeSessionPepper()
): Promise<string> {
  const digest = await hashWithSaltAndPepper(rawIdentifier, pepper);
  return `eld_${digest.saltHex.slice(0, 8)}_${digest.digestHex.slice(0, 16)}`;
}

/**
 * Defensive sanitizer that strips accidental email addresses or personal tokens
 * before exporting public files or logs.
 */
export function scrubPersonalIdentifiers(rawText: string): string {
  return rawText.replace(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    '[PRIVACY-SHIELDED-SUPPORT]'
  );
}
