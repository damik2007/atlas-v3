// E1 matchTenders: weighted 0..100 score with a plain-English reason for every factor.
// Imports: minisearch (text signal only), ./eligibility.js, ./roadmap.js, ./util.js
import MiniSearch from 'minisearch';
import { differenceInBusinessDays, startOfDay } from 'date-fns';
import { checkEligibility } from './eligibility.js';
import { buildRoadmap } from './roadmap.js';
// ASSEMBLER FIX: remove unused avgTurnover import
import { RELATED, clamp, daysLeft, deadlineOf, fmtUSD, regionOf, round, sectorWords, toBusinessDay } from './util.js';

/** Factor weights. They add up to exactly 1. */
export const WEIGHTS = { sector: 0.28, text: 0.22, size: 0.15, geography: 0.12, deadline: 0.1, eligibility: 0.13 };

const docOf = (t) => ({ id: t.id, title: t.title, summary: t.summary, keywords: (t.keywords || []).join(' '), buyer: t.buyer?.name || '', sector: sectorWords(t.sector) });

/** Words that describe the company, used when the person typed no search. */
const keywordBag = (c) => [...(c.sectors || []).map(sectorWords), ...(c.categories || []), ...(c.pastProjects || []).map((p) => p.title)].join(' ');

/** Apply the caller's filters (missing filter = no limit). */
function passes(t, f, today) {
  if (!f) return true;
  if (f.countries?.length && !f.countries.includes(t.country)) return false;
  if (f.sectors?.length && !f.sectors.includes(t.sector)) return false;
  if (f.categories?.length && !f.categories.includes(t.category)) return false;
  if (f.minValueUSD != null && t.valueUSD < f.minValueUSD) return false;
  if (f.maxValueUSD != null && t.valueUSD > f.maxValueUSD) return false;
  if (f.closingSoon) { const d = daysLeft(t, today); if (d < 1 || d > 10) return false; }
  return true;
}

/**
 * Rank tenders for a company.
 * @param {any} company @param {any[]} tenders
 * @param {{query?:string, filters?:any, today:Date}} opts
 * @returns {{tenderId:string, score:number, breakdown:{factor:string, weight:number, raw:number, points:number, why:string}[]}[]}
 */
export function matchTenders(company, tenders, opts) {
  const today = startOfDay(opts.today);
  const pool = (tenders || []).filter((t) => passes(t, opts.filters, today));
  const q = (opts.query || '').trim();

  // text signal
  const ms = new MiniSearch({ fields: ['title', 'summary', 'keywords', 'buyer', 'sector'], storeFields: [] });
  ms.addAll(pool.map(docOf));
  const search = (text) => new Map(ms.search(text, { prefix: true }).map((r) => [r.id, r.score]));
  let scores = q ? search(q) : search(keywordBag(company));
  const max = Math.max(0, ...scores.values());
  const textRaw = (id) => (q ? (max ? (scores.get(id) || 0) / max : 0) : max ? (scores.get(id) || 0) / max : 0.5);

  const cap = company.bidCapacityUSD || 0;
  const rows = pool.map((t) => {
    const elig = checkEligibility(company, t, { today });
    const road = buildRoadmap(t, company, { today, eligibility: elig });
    const left = daysLeft(t, today);

    // sector
    const own = (company.sectors || []).includes(t.sector);
    const rel = !own && (company.sectors || []).some((s) => RELATED[s]?.has(t.sector));
    const sRaw = own ? 1 : rel ? 0.25 : 0;
    const sWhy = own ? `This is ${sectorWords(t.sector)} work, which is one of your sectors.` : rel ? `This is ${sectorWords(t.sector)} work, close to one of your sectors.` : `This is ${sectorWords(t.sector)} work, which is outside your sectors.`;

    // text
    const tRaw = textRaw(t.id);
    const tWhy = q ? (tRaw > 0 ? `It matches your search "${q}" (${Math.round(tRaw * 100)}% as strong as the best match).` : `It does not match your search "${q}".`) : max ? `Its wording matches your company profile (${Math.round(tRaw * 100)}% as strong as the best match).` : 'No search was typed, so this counts as neutral.';

    // size
    const x = cap > 0 && t.valueUSD > 0 ? Math.log10(t.valueUSD / cap) : 2;
    let zRaw = Math.max(0.05, Math.exp(-(x * x) / (2 * 0.35 * 0.35)));
    if (t.valueUSD > 3 * cap) zRaw = Math.min(zRaw, 0.1);
    const ratio = cap > 0 ? t.valueUSD / cap : Infinity;
    const zWhy = `Your bid capacity is ${fmtUSD(cap)}; this job is ${fmtUSD(t.valueUSD)}, ${ratio > 3 ? 'far too big' : ratio > 1.3 ? 'a stretch' : ratio >= 0.5 ? 'a comfortable fit' : 'quite small for you'}.`;

    // geography
    const countryCheck = elig.checks.find((c) => c.id === 'country');
    const target = (company.targetCountries || []).includes(t.country);
    const same = regionOf(t.country) === regionOf(company.country);
    let gRaw = target ? 1 : same ? 0.6 : 0.3;
    let gWhy = target ? `${t.country} is one of your target countries.` : same ? `${t.country} is in your home region.` : `${t.country} is outside your target countries and home region.`;
    if (countryCheck?.status === 'fail') { gRaw = 0; gWhy = `Companies from ${company.country} cannot bid in ${t.country} for this tender.`; }

    // deadline
    const start0 = toBusinessDay(today, 1);
    const avail = Math.max(-1, differenceInBusinessDays(toBusinessDay(deadlineOf(t, today), -1), start0));
    const prep = road.totalWorkingDays;
    let dRaw;
    if (left < 0) dRaw = 0;
    else if (avail >= prep) dRaw = 1;
    else if (avail >= prep / 2) dRaw = 0.3 + 0.7 * ((avail - prep / 2) / (prep / 2));
    else dRaw = 0.05;
    const dWhy = left < 0 ? 'The deadline has passed.' : `You have ${Math.max(0, avail)} working days and the plan needs about ${prep}${avail >= prep ? ', so there is enough time.' : avail >= prep / 2 ? ', so it is tight.' : ', so it is very unlikely you can finish.'}`;

    // eligibility
    const eRaw = elig.score / 100;
    const eWhy = `Your eligibility score is ${elig.score}/100 (${elig.verdict.replace('_', ' ')}).`;

    const raw = { sector: [sRaw, sWhy], text: [tRaw, tWhy], size: [zRaw, zWhy], geography: [gRaw, gWhy], deadline: [dRaw, dWhy], eligibility: [eRaw, eWhy] };
    const breakdown = Object.keys(WEIGHTS).map((factor) => {
      const [r, why] = raw[factor];
      const rr = clamp(r, 0, 1);
      return { factor, weight: WEIGHTS[factor], raw: round(rr, 3), points: round(WEIGHTS[factor] * rr * 100, 2), why };
    });
    return { tenderId: t.id, score: round(breakdown.reduce((s, b) => s + b.points, 0), 1), breakdown };
  });
  return rows.sort((a, b) => b.score - a.score || (a.tenderId < b.tenderId ? -1 : a.tenderId > b.tenderId ? 1 : 0));
}
