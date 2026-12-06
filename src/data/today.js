/** Returns today's date at local midnight. The whole app uses this so the demo never goes stale. */
export function getToday() {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}
