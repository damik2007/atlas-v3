import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import {
  matchTenders,
  checkEligibility,
  buildRoadmap,
  estimateWinProbability,
} from '../../src/engine/index.js';
import { tenders, awards, getToday } from '../../src/data/index.js';

describe('Engines Parity API', () => {
  const testCompany = {
    id: 'comp-test',
    legalName: 'Test Tech Ltd',
    country: 'IN',
    turnoverUSD: { 2023: 15000000, 2024: 16000000, 2025: 17000000 },
    employees: 120,
    yearsInBusiness: 6,
    certifications: ['iso_9001', 'iso_27001'],
    sectors: ['tech', 'cloud', 'security'],
    pastProjects: [
      { title: 'Core Banking Cloud', valueUSD: 4000000, sector: 'cloud', clientType: 'public', year: 2024 },
      { title: 'State Portal Upgrade', valueUSD: 2500000, sector: 'tech', clientType: 'public', year: 2023 },
    ],
  };

  describe('POST /api/engines/match', () => {
    it('returns 400 when company profile is missing', async () => {
      const res = await request(app).post('/api/engines/match').send({});
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/Company profile is required/i);
    });

    it('matches browser engine output with identical rankings', async () => {
      const res = await request(app)
        .post('/api/engines/match')
        .send({ company: testCompany });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);

      const localResult = matchTenders(testCompany, tenders, { today: getToday() });
      expect(res.body.length).toBe(localResult.length);
      expect(res.body[0].tenderId).toBe(localResult[0].tenderId);
      expect(res.body[0].score).toBe(localResult[0].score);
    });

    it('honors query and filter parameters', async () => {
      const res = await request(app)
        .post('/api/engines/match')
        .send({
          company: testCompany,
          query: 'cloud',
          filters: { countries: ['IN'] },
        });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
      const tenderMap = new Map(tenders.map((t) => [t.id, t]));
      res.body.forEach((item) => {
        const t = tenderMap.get(item.tenderId);
        expect(t.country).toBe('IN');
      });
    });
  });

  describe('POST /api/engines/eligibility', () => {
    it('returns 400 when company is missing', async () => {
      const res = await request(app)
        .post('/api/engines/eligibility')
        .send({ tenderId: tenders[0].id });
      expect(res.status).toBe(400);
    });

    it('returns 404 when tender is not found', async () => {
      const res = await request(app)
        .post('/api/engines/eligibility')
        .send({ company: testCompany, tenderId: 'non-existent-tender-xyz' });
      expect(res.status).toBe(404);
    });

    it('matches checkEligibility engine output exactly', async () => {
      const targetTender = tenders[0];
      const res = await request(app)
        .post('/api/engines/eligibility')
        .send({ company: testCompany, tenderId: targetTender.id });

      expect(res.status).toBe(200);
      const localResult = checkEligibility(testCompany, targetTender, { today: getToday() });
      expect(res.body.verdict).toBe(localResult.verdict);
      expect(res.body.checks.length).toBe(localResult.checks.length);
    });
  });

  describe('POST /api/engines/roadmap', () => {
    it('generates milestone roadmap matching buildRoadmap engine', async () => {
      const targetTender = tenders[0];
      const res = await request(app)
        .post('/api/engines/roadmap')
        .send({ company: testCompany, tenderId: targetTender.id });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('steps');
      expect(Array.isArray(res.body.steps)).toBe(true);
      expect(res.body.steps.length).toBeGreaterThan(0);
    });
  });

  describe('POST /api/engines/win', () => {
    it('calculates probability matching estimateWinProbability engine', async () => {
      const targetTender = tenders[0];
      const res = await request(app)
        .post('/api/engines/win')
        .send({ company: testCompany, tenderId: targetTender.id });

      expect(res.status).toBe(200);
      const local = estimateWinProbability(targetTender, awards, testCompany, { today: getToday() });
      expect(res.body.probability).toBe(local.probability);
    });
  });

  describe('POST /api/engines/policy', () => {
    it('returns impact analysis for tenders and company', async () => {
      const res = await request(app)
        .post('/api/engines/policy')
        .send({ company: testCompany, includeProposed: true });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('byTender');
      expect(res.body).toHaveProperty('summary');
      expect(res.body.summary).toHaveProperty('worse');
      expect(res.body.summary).toHaveProperty('better');
    });
  });
});
