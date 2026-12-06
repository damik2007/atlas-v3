// Password hashing and timing-safe verification using Node.js crypto.scrypt
import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(crypto.scrypt);

const SCRYPT_PARAMS = {
  N: 16384,
  r: 8,
  p: 1,
  maxmem: 32 * 1024 * 1024,
};
const KEY_LEN = 64;

/**
 * Hash a plain password using scrypt with a fresh cryptographic salt.
 * @param {string} password
 * @returns {Promise<string>} Format: scrypt$16384$8$1$saltB64$hashB64
 */
export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derivedKey = await scryptAsync(password, salt, KEY_LEN, SCRYPT_PARAMS);
  const saltB64 = salt.toString('base64');
  const hashB64 = derivedKey.toString('base64');
  return `scrypt$${SCRYPT_PARAMS.N}$${SCRYPT_PARAMS.r}$${SCRYPT_PARAMS.p}$${saltB64}$${hashB64}`;
}

/**
 * Verify a plain password against a stored scrypt hash string in constant time.
 * @param {string} password
 * @param {string} storedHash
 * @returns {Promise<boolean>}
 */
export async function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string' || !storedHash.startsWith('scrypt$')) {
    return false;
  }

  const parts = storedHash.split('$');
  if (parts.length !== 6) {
    return false;
  }

  const [, nStr, rStr, pStr, saltB64, hashB64] = parts;
  const N = parseInt(nStr, 10);
  const r = parseInt(rStr, 10);
  const p = parseInt(pStr, 10);

  const salt = Buffer.from(saltB64, 'base64');
  const expectedHash = Buffer.from(hashB64, 'base64');

  const derivedKey = await scryptAsync(password, salt, expectedHash.length, { N, r, p, maxmem: 32 * 1024 * 1024 });

  if (derivedKey.length !== expectedHash.length) {
    return false;
  }

  return crypto.timingSafeEqual(derivedKey, expectedHash);
}

// Precomputed dummy hash for timing attack defense when an email is not found
const DUMMY_SALT = crypto.randomBytes(16).toString('base64');
const DUMMY_HASH = crypto.randomBytes(64).toString('base64');
const DUMMY_STORED = `scrypt$16384$8$1$${DUMMY_SALT}$${DUMMY_HASH}`;

/**
 * Runs a dummy verification calculation to equalize response timing when a user is not found.
 */
export async function dummyVerify(password) {
  try {
    await verifyPassword(password, DUMMY_STORED);
  } catch {}
  return false;
}
