// Web Worker for ATLAS compute engines
// Offloads heavy matching, eligibility, and policy simulations off the main thread.
import * as engines from '@engine';

self.onmessage = async (e) => {
  const { id, method, args = [] } = e.data || {};
  if (!id || !method) return;

  try {
    const fn = engines[method];
    if (typeof fn !== 'function') {
      throw new Error(`Engine method "${method}" not found`);
    }
    const result = await fn(...args);
    self.postMessage({ id, ok: true, result });
  } catch (err) {
    self.postMessage({
      id,
      ok: false,
      error: err?.message || String(err),
    });
  }
};
