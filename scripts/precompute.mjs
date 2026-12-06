// Build-time precomputation script for ATLAS
// Precomputes country stats, serialized MiniSearch index, and demo company results into JSON assets.
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import MiniSearch from 'minisearch';

import { countries, demoCompanies, tenders, clauses, policyEvents, getToday } from '../src/data/index.js';
import { matchTenders, checkEligibility, analyzePolicyImpact } from '../src/engine/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(__dirname, '../src/data/precomputed');
mkdirSync(outDir, { recursive: true });

const today = getToday();

console.log('Precomputing ATLAS assets at build time...');

// 1. Country stats
const countryStats = {};
for (const c of countries) {
  const cTenders = tenders.filter((t) => t.country === c.code);
  const openTenders = cTenders.filter((t) => t.status !== 'closed');
  const closingSoon = cTenders.filter((t) => t.status === 'closing_soon');
  const totalVal = cTenders.reduce((sum, t) => sum + (t.valueUSD || 0), 0);
  const sectorDist = {};
  for (const t of cTenders) {
    sectorDist[t.sector] = (sectorDist[t.sector] || 0) + 1;
  }

  countryStats[c.code] = {
    code: c.code,
    name: c.name,
    tendersCount: cTenders.length,
    openCount: openTenders.length,
    closingSoonCount: closingSoon.length,
    totalValueUSD: totalVal,
    avgValueUSD: cTenders.length ? Math.round(totalVal / cTenders.length) : 0,
    sectorsDistribution: sectorDist,
  };
}
writeFileSync(resolve(outDir, 'countryStats.json'), JSON.stringify(countryStats, null, 2));
console.log(`✓ Precomputed stats for ${countries.length} countries`);

// 2. Serialized MiniSearch index
function docOf(t) {
  return {
    id: t.id,
    title: t.title || '',
    summary: t.summary || '',
    keywords: Array.isArray(t.keywords) ? t.keywords.join(' ') : '',
    buyer: t.buyer?.name || '',
    sector: t.sector || '',
  };
}

const ms = new MiniSearch({
  fields: ['title', 'summary', 'keywords', 'buyer', 'sector'],
  storeFields: ['id'],
});
ms.addAll(tenders.map(docOf));
writeFileSync(resolve(outDir, 'searchIndex.json'), JSON.stringify(ms));
console.log(`✓ Precomputed MiniSearch index (${tenders.length} documents)`);

// 3. Demo company matches & impact
const demoMatches = {};
const demoImpacts = {};

for (const company of demoCompanies) {
  // Closing soon
  try {
    const closingResults = matchTenders(company, tenders, { today, filters: { closingSoon: true } })
      .slice(0, 6)
      .map((r) => {
        const t = tenders.find((x) => x.id === r.tenderId);
        return t ? { tenderId: r.tenderId, score: r.score, verdict: checkEligibility(company, t, { today }).verdict } : null;
      })
      .filter(Boolean);

    demoMatches[company.id] = {
      closingSoon: closingResults,
    };
  } catch (err) {
    console.error(`Error computing matches for ${company.id}:`, err);
  }

  // Policy impact
  try {
    const activeEvents = policyEvents.filter((e) => e.status !== 'proposed');
    demoImpacts[company.id] = {
      standard: analyzePolicyImpact({ tenders, company, policyEvents: activeEvents, clauses, today }),
      withProposed: analyzePolicyImpact({ tenders, company, policyEvents, clauses, today }),
    };
  } catch (err) {
    console.error(`Error computing impact for ${company.id}:`, err);
  }
}

writeFileSync(resolve(outDir, 'demoMatches.json'), JSON.stringify(demoMatches, null, 2));
writeFileSync(resolve(outDir, 'demoImpacts.json'), JSON.stringify(demoImpacts, null, 2));
console.log(`✓ Precomputed demo matches & policy impacts for ${demoCompanies.length} demo companies`);

console.log('Build precomputations completed successfully.');
