// Configuration for ATLAS Express API
import crypto from 'node:crypto';

// Safely load local .env if present
try {
  process.loadEnvFile?.();
} catch {}

export const isProd = process.env.NODE_ENV === 'production';
export const isTest = process.env.NODE_ENV === 'test';

export const PORT = parseInt(process.env.PORT || '3001', 10);

// In production, refuse to start without a secure JWT_SECRET of at least 32 characters
const envSecret = process.env.JWT_SECRET;
if (isProd && (!envSecret || envSecret.trim().length < 32)) {
  throw new Error('FATAL: JWT_SECRET environment variable must be at least 32 characters long in production');
}

export const JWT_SECRET = envSecret || 'dev-atlas-jwt-secret-at-least-32-chars-long-local-only';
export const MONGODB_URI = process.env.MONGODB_URI || '';

// Require explicit EXPORT_KEY (>=16 chars) in production; generate ephemeral runtime key in local/test
const envExportKey = process.env.EXPORT_KEY ? process.env.EXPORT_KEY.trim() : '';
export const EXPORT_KEY = isProd
  ? (envExportKey.length >= 16 ? envExportKey : '')
  : (envExportKey || crypto.randomBytes(24).toString('hex'));

export const SEED_DEMO = process.env.SEED_DEMO === 'true';
export const DEMO_PASSWORD_A = process.env.DEMO_PASSWORD_A || '';
export const DEMO_PASSWORD_B = process.env.DEMO_PASSWORD_B || '';
export const PASSWORD_DAMIK = process.env.PASSWORD_DAMIK || '';
export const PASSWORD_RAGU = process.env.PASSWORD_RAGU || '';
export const PASSWORD_ADITYA = process.env.PASSWORD_ADITYA || '';

// Parse CORS origin patterns, supporting wildcard subdomains like https://*.atlas-tenders.pages.dev
const rawCors = process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:4173,https://atlas-tenders.pages.dev,https://*.atlas-tenders.pages.dev';

export const allowedOriginPatterns = rawCors
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
  .map((pattern) => {
    if (pattern.includes('*')) {
      const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
      return new RegExp(`^${escaped}$`);
    }
    return pattern;
  });

export function isOriginAllowed(origin) {
  if (!origin) return true; // allow same-origin, curl, server-to-server, newman
  for (const p of allowedOriginPatterns) {
    if (typeof p === 'string' && p === origin) return true;
    if (p instanceof RegExp && p.test(origin)) return true;
  }
  return false;
}
