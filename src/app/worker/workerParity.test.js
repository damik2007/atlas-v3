import { describe, it, expect } from 'vitest';
import * as syncEngines from '@engine';
import * as asyncEngines from './engineClient.js';
import { demoCompanies, tenders, awards, clauses, policyEvents, getToday } from '../../data/index.js';

describe('Web Worker & Engine Client Parity', () => {
  const company = demoCompanies[0];
  const tender = tenders[0];
  const today = getToday();

  it('runs matchTendersAsync and matches sync matchTenders', async () => {
    const syncRes = syncEngines.matchTenders(company, tenders.slice(0, 10), { today });
    const asyncRes = await asyncEngines.matchTendersAsync(company, tenders.slice(0, 10), { today });
    expect(asyncRes).toEqual(syncRes);
  });

  it('runs checkEligibilityAsync and matches sync checkEligibility', async () => {
    const syncRes = syncEngines.checkEligibility(company, tender, { today });
    const asyncRes = await asyncEngines.checkEligibilityAsync(company, tender, { today });
    expect(asyncRes).toEqual(syncRes);
  });

  it('runs explainLawsAsync and matches sync explainLaws', async () => {
    const syncRes = syncEngines.explainLaws(tender, { today });
    const asyncRes = await asyncEngines.explainLawsAsync(tender, { today });
    expect(asyncRes).toEqual(syncRes);
  });

  it('runs buildRoadmapAsync and matches sync buildRoadmap', async () => {
    const syncRes = syncEngines.buildRoadmap(tender, company, { today });
    const asyncRes = await asyncEngines.buildRoadmapAsync(tender, company, { today });
    expect(asyncRes).toEqual(syncRes);
  });

  it('runs estimateWinProbabilityAsync and matches sync estimateWinProbability', async () => {
    const syncRes = syncEngines.estimateWinProbability(tender, awards, company, { today });
    const asyncRes = await asyncEngines.estimateWinProbabilityAsync(tender, awards, company, { today });
    expect(asyncRes).toEqual(syncRes);
  });

  it('runs redFlagsAsync and matches sync redFlags', async () => {
    const syncRes = syncEngines.redFlags(tender, awards, { today });
    const asyncRes = await asyncEngines.redFlagsAsync(tender, awards, { today });
    expect(asyncRes).toEqual(syncRes);
  });

  it('runs similarTendersAsync and matches sync similarTenders', async () => {
    const syncRes = syncEngines.similarTenders(tender, tenders.slice(0, 20), 3);
    const asyncRes = await asyncEngines.similarTendersAsync(tender, tenders.slice(0, 20), 3);
    expect(asyncRes).toEqual(syncRes);
  });

  it('runs whatIfAsync and matches sync whatIf', async () => {
    const syncRes = syncEngines.whatIf(company, tender, { turnover: company.turnoverEUR * 2 }, { today });
    const asyncRes = await asyncEngines.whatIfAsync(company, tender, { turnover: company.turnoverEUR * 2 }, { today });
    expect(asyncRes).toEqual(syncRes);
  });

  it('runs closeGapsAsync and matches sync closeGaps', async () => {
    const syncRes = syncEngines.closeGaps(company, tender, { today });
    const asyncRes = await asyncEngines.closeGapsAsync(company, tender, { today });
    expect(asyncRes).toEqual(syncRes);
  });

  it('runs priceGuideAsync and matches sync priceGuide', async () => {
    const syncRes = syncEngines.priceGuide(tender, awards);
    const asyncRes = await asyncEngines.priceGuideAsync(tender, awards);
    expect(asyncRes).toEqual(syncRes);
  });

  it('runs analyzePolicyImpactAsync and matches sync analyzePolicyImpact', async () => {
    const syncRes = syncEngines.analyzePolicyImpact({
      tenders: tenders.slice(0, 10),
      company,
      policyEvents,
      clauses,
      today,
    });
    const asyncRes = await asyncEngines.analyzePolicyImpactAsync({
      tenders: tenders.slice(0, 10),
      company,
      policyEvents,
      clauses,
      today,
    });
    expect(asyncRes).toEqual(syncRes);
  });

  it('fails cleanly on unknown engine method', async () => {
    await expect(asyncEngines.runEngine('nonexistentMethod')).rejects.toThrow();
  });
});
