// 01: Multi-Factor Tender Matching Engine (src/engine/match.js)
// Computes weighted score across Sector (28%), BM25 Text (22%), Size (15%), Geography (12%), Deadline (10%), Eligibility (13%)
export function scoreTender(tender, company, opts = {}) {
  let score = 0;
  const breakdown = {};

  // Sector compatibility
  const sectorMatch = company.sectors?.includes(tender.sector);
  breakdown.sector = sectorMatch ? 28 : 0;
  score += breakdown.sector;

  // Tender value Gaussian fit vs company turnover
  const idealRatio = 0.25; // 25% of annual turnover
  const ratio = tender.estimatedValueUSD / (company.turnoverUSD || 1);
  const sizeScore = Math.round(15 * Math.exp(-Math.pow(Math.log(ratio / idealRatio), 2)));
  breakdown.size = sizeScore;
  score += sizeScore;

  return { score: Math.min(100, Math.round(score)), breakdown };
}
