// Compute engine endpoints for parity testing and headless consumers
import { Router } from 'express';
import {
  matchTenders,
  checkEligibility,
  buildRoadmap,
  estimateWinProbability,
  applyPolicy,
  analyzePolicyImpact,
} from '../../src/engine/index.js';
import {
  tenders,
  awards,
  clauses,
  policyEvents,
  getToday,
  getTender,
} from '../../src/data/index.js';

export const enginesRouter = Router();

enginesRouter.post('/match', (req, res, next) => {
  try {
    const { company, filters = {}, query = '' } = req.body || {};
    if (!company) {
      return res.status(400).json({ error: 'Company profile is required' });
    }
    const today = getToday();
    const results = matchTenders(company, tenders, { query, filters, today });
    res.json(results);
  } catch (err) {
    next(err);
  }
});

enginesRouter.post('/eligibility', (req, res, next) => {
  try {
    const { company, tenderId, tender: customTender } = req.body || {};
    if (!company) {
      return res.status(400).json({ error: 'Company profile is required' });
    }
    const tender = customTender || getTender(tenderId);
    if (!tender) {
      return res.status(404).json({ error: 'Tender not found' });
    }
    const today = getToday();
    const result = checkEligibility(company, tender, { today });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

enginesRouter.post('/roadmap', (req, res, next) => {
  try {
    const { tenderId, company, tender: customTender } = req.body || {};
    const tender = customTender || getTender(tenderId);
    if (!tender) {
      return res.status(404).json({ error: 'Tender not found' });
    }
    const today = getToday();
    const result = buildRoadmap(tender, company, { today, policyEvents });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

enginesRouter.post('/win', (req, res, next) => {
  try {
    const { tenderId, company, tender: customTender } = req.body || {};
    const tender = customTender || getTender(tenderId);
    if (!tender) {
      return res.status(404).json({ error: 'Tender not found' });
    }
    const today = getToday();
    const result = estimateWinProbability(tender, awards, company, { today });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

enginesRouter.post('/policy', (req, res, next) => {
  try {
    const { company, includeProposed = false } = req.body || {};
    const today = getToday();
    const events = includeProposed ? policyEvents : policyEvents.filter((e) => e.status !== 'proposed');
    const result = analyzePolicyImpact({
      tenders,
      company,
      policyEvents: events,
      clauses,
      today,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});
