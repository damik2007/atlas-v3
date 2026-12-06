// Catalog endpoints serving countries, tenders, awards, clauses, policy events with ETag caching and XML views
import { Router } from 'express';
import crypto from 'node:crypto';
import {
  countries,
  tenders,
  awards,
  clauses,
  policyEvents,
  getCountry,
  getTender,
} from '../../src/data/index.js';
import countryStatsPrecomputed from '../../src/data/precomputed/countryStats.json' with { type: 'json' };

export const catalogRouter = Router();

// Helper to compute ETag and handle 304 conditional responses
function sendWithCache(req, res, data) {
  const body = JSON.stringify(data);
  const hash = crypto.createHash('sha1').update(body).digest('base64');
  const etag = `W/"${hash.slice(0, 27)}"`;

  res.setHeader('Cache-Control', 'public, max-age=300');
  res.setHeader('ETag', etag);

  if (req.headers['if-none-match'] === etag) {
    return res.status(304).end();
  }

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.send(body);
}

catalogRouter.get('/countries', (req, res) => {
  sendWithCache(req, res, countries);
});

catalogRouter.get('/countries/:code', (req, res) => {
  const c = getCountry(req.params.code.toUpperCase());
  if (!c) {
    return res.status(404).json({ error: 'Country not found' });
  }
  sendWithCache(req, res, c);
});

catalogRouter.get('/tenders', (req, res) => {
  let list = tenders;
  const { country, sector, category, status } = req.query;
  if (country) list = list.filter((t) => t.country === String(country).toUpperCase());
  if (sector) list = list.filter((t) => t.sector === String(sector));
  if (category) list = list.filter((t) => t.category === String(category));
  if (status) list = list.filter((t) => t.status === String(status));
  sendWithCache(req, res, list);
});

catalogRouter.get('/tenders/:id.xml', (req, res) => {
  const t = getTender(req.params.id);
  if (!t) {
    return res.status(404).type('application/xml').send('<error>Tender not found</error>');
  }

  // XML view satisfying Syllabus Module 1 requirement
  const escapeXml = (str) =>
    String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<tender>
  <id>${escapeXml(t.id)}</id>
  <title>${escapeXml(t.title)}</title>
  <summary>${escapeXml(t.summary)}</summary>
  <country>${escapeXml(t.country)}</country>
  <sector>${escapeXml(t.sector)}</sector>
  <category>${escapeXml(t.category)}</category>
  <valueUSD>${t.valueUSD || 0}</valueUSD>
  <status>${escapeXml(t.status)}</status>
  <daysToDeadline>${t.daysToDeadline || 0}</daysToDeadline>
  <buyer>
    <name>${escapeXml(t.buyer?.name)}</name>
    <type>${escapeXml(t.buyer?.type)}</type>
  </buyer>
</tender>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.send(xml);
});

catalogRouter.get('/tenders/:id', (req, res) => {
  const t = getTender(req.params.id);
  if (!t) {
    return res.status(404).json({ error: 'Tender not found' });
  }
  sendWithCache(req, res, t);
});

catalogRouter.get('/awards', (req, res) => {
  const { country, sector, category } = req.query;
  let list = awards;
  if (country) list = list.filter((a) => a.country === String(country).toUpperCase());
  if (sector) list = list.filter((a) => a.sector === String(sector));
  if (category) list = list.filter((a) => a.category === String(category));
  sendWithCache(req, res, list);
});

catalogRouter.get('/clauses', (req, res) => {
  sendWithCache(req, res, clauses);
});

catalogRouter.get('/policy-events', (req, res) => {
  sendWithCache(req, res, policyEvents);
});

catalogRouter.get('/stats/countries', (req, res) => {
  sendWithCache(req, res, countryStatsPrecomputed);
});
