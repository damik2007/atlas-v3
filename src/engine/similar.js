// E11 similarTenders: TF-IDF vectors + cosine similarity. IDF is cached per pool (WeakMap keyed by the pool array).
const STOP = new Set(['the', 'and', 'for', 'with', 'are', 'that', 'this', 'from', 'will', 'has', 'have', 'its', 'into', 'than', 'who', 'may', 'can', 'all', 'one', 'two', 'sample']);

/** Lower-case words of length 3+ without filler words. @param {string} s */
export const tokens = (s) => String(s || '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w));

/** Text used for one tender or award. */
const textOf = (x) => [x.title, x.summary, (x.keywords || []).join(' '), String(x.sector || '').replace(/_/g, ' '), x.category, x.buyer?.name || x.buyerName].join(' ');

const cache = new WeakMap(); // pool -> {idf:Map, vec:Map<id,Map>}

function stats(pool) {
  let s = cache.get(pool);
  if (s) return s;
  const df = new Map();
  for (const it of pool) for (const w of new Set(tokens(textOf(it)))) df.set(w, (df.get(w) || 0) + 1);
  const n = pool.length;
  const idf = new Map([...df].map(([w, d]) => [w, Math.log((n + 1) / (d + 1)) + 1]));
  s = { idf, n, vec: new Map() };
  cache.set(pool, s);
  return s;
}

function vector(item, s) {
  const key = item.id;
  if (s.vec.has(key)) return s.vec.get(key);
  const tf = new Map();
  for (const w of tokens(textOf(item))) tf.set(w, (tf.get(w) || 0) + 1);
  const v = new Map();
  let norm = 0;
  for (const [w, c] of tf) { const x = (1 + Math.log(c)) * (s.idf.get(w) ?? Math.log(s.n + 1) + 1); v.set(w, x); norm += x * x; }
  const out = { v, norm: Math.sqrt(norm) };
  s.vec.set(key, out);
  return out;
}

/**
 * Cosine similarity of two items using the pool's IDF. Symmetric; an item compared with itself gives 1.
 * @param {any} a @param {any} b @param {any[]} pool @returns {number} 0..1
 */
export function similarity(a, b, pool) {
  const s = stats(pool);
  const A = vector(a, s), B = vector(b, s);
  if (!A.norm || !B.norm) return 0;
  const [small, big] = A.v.size <= B.v.size ? [A.v, B.v] : [B.v, A.v];
  let dot = 0;
  for (const [w, x] of small) { const y = big.get(w); if (y) dot += x * y; }
  return Math.min(1, Math.max(0, dot / (A.norm * B.norm)));
}

/**
 * The k items most like this tender (the tender itself is left out).
 * @param {any} tender @param {any[]} pool @param {number} k
 * @returns {{item:any, similarity:number}[]}
 */
export function similarTenders(tender, pool, k) {
  const list = pool || [];
  return list.filter((it) => it.id !== tender.id)
    .map((item) => ({ item, similarity: similarity(tender, item, list) }))
    .sort((a, b) => b.similarity - a.similarity || (a.item.id < b.item.id ? -1 : a.item.id > b.item.id ? 1 : 0))
    .slice(0, Math.max(0, k | 0));
}
