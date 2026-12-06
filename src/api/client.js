// Thin, resilient fetch client for ATLAS REST API
// Enforces 6s timeout, ETag caching in sessionStorage, Bearer auth, and graceful fallback

export const API_BASE = import.meta.env.VITE_API_URL || (
  typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? 'http://localhost:3098'
    : 'https://atlas-tenders-api-k79b.azurewebsites.net'
);

const TOKEN_KEY = 'atlas_auth_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

export function setStoredToken(token, remember = true) {
  try {
    if (!token) {
      clearStoredToken();
      return;
    }
    if (remember) {
      localStorage.setItem(TOKEN_KEY, token);
      sessionStorage.removeItem(TOKEN_KEY);
    } else {
      sessionStorage.setItem(TOKEN_KEY, token);
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Storage access blocked; continue in-memory
  }
}

export function clearStoredToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  } catch (_err) {
    // Ignore storage availability errors
  }
}

const ETAG_CACHE_PREFIX = 'atlas_etag_';

function getCachedEtagResponse(url) {
  try {
    const raw = sessionStorage.getItem(ETAG_CACHE_PREFIX + url);
    return raw ? JSON.parse(raw) : null;
  } catch (_err) {
    return null;
  }
}

function setCachedEtagResponse(url, etag, data) {
  try {
    sessionStorage.setItem(ETAG_CACHE_PREFIX + url, JSON.stringify({ etag, data }));
  } catch (_err) {
    // Ignore storage quota errors
  }
}

/**
 * Robust API fetch wrapper
 * @param {string} endpoint e.g. '/api/tenders'
 * @param {RequestInit & { timeoutMs?: number, skipAuth?: boolean }} [options]
 */
export async function apiFetch(endpoint, options = {}) {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint}`;
  const method = (options.method || 'GET').toUpperCase();
  const timeoutMs = options.timeoutMs || 6000;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }

  const token = getStoredToken();
  if (token && !options.skipAuth && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let cached = null;
  if (method === 'GET') {
    cached = getCachedEtagResponse(url);
    if (cached?.etag) {
      headers.set('If-None-Match', cached.etag);
    }
  }

  try {
    const res = await fetch(url, {
      ...options,
      method,
      headers,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.status === 304 && cached) {
      return { ok: true, status: 200, data: cached.data, fromCache: true };
    }

    if (res.status === 204) {
      return { ok: true, status: 204, data: null };
    }

    const contentType = res.headers.get('content-type') || '';
    let data;
    if (contentType.includes('application/json')) {
      data = await res.json();
    } else {
      data = await res.text();
    }

    if (res.ok) {
      if (method === 'GET') {
        const etag = res.headers.get('etag');
        if (etag) setCachedEtagResponse(url, etag, data);
      }
      return { ok: true, status: res.status, data };
    }

    return {
      ok: false,
      status: res.status,
      error: data?.error || data?.message || `Request failed with status ${res.status}`,
      details: data?.details,
    };
  } catch (err) {
    clearTimeout(timer);
    const isTimeout = err.name === 'AbortError';
    console.warn(`[ATLAS API] ${method} ${endpoint} failed (${isTimeout ? 'Timeout 6s' : err.message}). Operating in browser-only fallback mode.`);
    return {
      ok: false,
      status: isTimeout ? 408 : 0,
      error: isTimeout ? 'Request timed out after 6 seconds' : 'Network unreachable, operating in browser-only mode',
      isOffline: true,
    };
  }
}
