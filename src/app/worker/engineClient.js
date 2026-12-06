// Engine Client: Async facade for Web Worker offloading with transparent sync fallback
import * as engines from '@engine';

let workerInstance = null;
let workerFailed = false;
let callSeq = 0;
const pendingCalls = new Map();

function getWorker() {
  if (workerFailed || typeof Worker === 'undefined') {
    return null;
  }
  if (!workerInstance) {
    try {
      workerInstance = new Worker(new URL('./engineWorker.js', import.meta.url), { type: 'module' });
      workerInstance.onmessage = (e) => {
        const { id, ok, result, error } = e.data || {};
        const p = pendingCalls.get(id);
        if (!p) return;
        pendingCalls.delete(id);
        if (ok) {
          p.resolve(result);
        } else {
          p.reject(new Error(error || 'Worker error'));
        }
      };
      workerInstance.onerror = (err) => {
        workerFailed = true;
        for (const [_id, p] of pendingCalls.entries()) {
          p.reject(err);
        }
        pendingCalls.clear();
        if (workerInstance) {
          try { workerInstance.terminate(); } catch (_err) { /* ignore */ }
          workerInstance = null;
        }
      };
    } catch (_err) {
      workerFailed = true;
      workerInstance = null;
    }
  }
  return workerInstance;
}

/**
 * Execute an engine method either via Web Worker or main-thread fallback.
 * @param {string} method
 * @param  {...any} args
 * @returns {Promise<any>}
 */
export async function runEngine(method, ...args) {
  const fn = engines[method];
  if (typeof fn !== 'function') {
    throw new Error(`Engine method "${method}" does not exist`);
  }

  const worker = getWorker();
  if (!worker) {
    return Promise.resolve().then(() => fn(...args));
  }

  const id = ++callSeq;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pendingCalls.delete(id);
      try {
        resolve(fn(...args));
      } catch (err) {
        reject(err);
      }
    }, 6000);

    pendingCalls.set(id, {
      resolve: (res) => {
        clearTimeout(timer);
        resolve(res);
      },
      reject: () => {
        clearTimeout(timer);
        try {
          resolve(fn(...args));
        } catch (err) {
          reject(err);
        }
      },
    });

    try {
      worker.postMessage({ id, method, args });
    } catch {
      clearTimeout(timer);
      pendingCalls.delete(id);
      resolve(fn(...args));
    }
  });
}

export const matchTendersAsync = (...args) => runEngine('matchTenders', ...args);
export const checkEligibilityAsync = (...args) => runEngine('checkEligibility', ...args);
export const explainLawsAsync = (...args) => runEngine('explainLaws', ...args);
export const buildRoadmapAsync = (...args) => runEngine('buildRoadmap', ...args);
export const estimateWinProbabilityAsync = (...args) => runEngine('estimateWinProbability', ...args);
export const priceGuideAsync = (...args) => runEngine('priceGuide', ...args);
export const applyPolicyAsync = (...args) => runEngine('applyPolicy', ...args);
export const analyzePolicyImpactAsync = (...args) => runEngine('analyzePolicyImpact', ...args);
export const whatIfAsync = (...args) => runEngine('whatIf', ...args);
export const closeGapsAsync = (...args) => runEngine('closeGaps', ...args);
export const redFlagsAsync = (...args) => runEngine('redFlags', ...args);
export const similarTendersAsync = (...args) => runEngine('similarTenders', ...args);
export const explainScoreAsync = (...args) => runEngine('explainScore', ...args);
export const toFactsAsync = (...args) => runEngine('toFacts', ...args);
