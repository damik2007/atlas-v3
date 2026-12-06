// 03: Empirical Bayes Win Rate & Wilson Confidence Interval (src/engine/win.js)
// Shrinks sparse historical tender awards towards regional prior and computes 95% binomial interval
export function estimateWinProbability(wins, totalBids, priorRate = 0.18, priorWeight = 10) {
  // Empirical Bayes posterior mean
  const posterior = (wins + priorWeight * priorRate) / (totalBids + priorWeight);

  // Wilson score interval (z = 1.96 for 95% confidence)
  const z = 1.96;
  const n = totalBids + priorWeight;
  const p = posterior;
  const denominator = 1 + (z * z) / n;
  const center = (p + (z * z) / (2 * n)) / denominator;
  const margin = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denominator;

  return {
    probability: Math.round(posterior * 100),
    low: Math.max(0, Math.round((center - margin) * 100)),
    high: Math.min(100, Math.round((center + margin) * 100))
  };
}
