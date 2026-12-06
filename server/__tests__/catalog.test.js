import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';

describe('Catalog Endpoints (/api)', () => {
  it('GET /api/countries returns 42 countries with ETag header', async () => {
    const res = await request(app).get('/api/countries');
    expect(res.status).toBe(200);
    expect(res.headers.etag).toBeDefined();
    expect(res.headers['cache-control']).toContain('public, max-age=300');
    expect(res.body).toHaveLength(42);
  });

  it('GET /api/countries/:code returns country details for valid ISO2', async () => {
    const res = await request(app).get('/api/countries/IN');
    expect(res.status).toBe(200);
    expect(res.body.code).toBe('IN');
    expect(res.body.name).toBe('India');
  });

  it('GET /api/countries/:code returns 404 for unknown country code', async () => {
    const res = await request(app).get('/api/countries/ZZ');
    expect(res.status).toBe(404);
  });

  it('GET /api/tenders returns all 300 tenders', async () => {
    const res = await request(app).get('/api/tenders');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(300);
  });

  it('GET /api/tenders supports query filters (country, sector)', async () => {
    const res = await request(app).get('/api/tenders?country=IN&sector=it_software');
    expect(res.status).toBe(200);
    for (const t of res.body) {
      expect(t.country).toBe('IN');
      expect(t.sector).toBe('it_software');
    }
  });

  it('GET /api/tenders/:id returns single tender', async () => {
    const res = await request(app).get('/api/tenders/TND-IN-0001');
    expect(res.status).toBe(200);
    expect(res.body.id).toBe('TND-IN-0001');
    expect(res.body.country).toBe('IN');
  });

  it('GET /api/tenders/:id.xml returns valid XML view with <tender> root tag', async () => {
    const res = await request(app).get('/api/tenders/TND-IN-0001.xml');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/xml');
    expect(res.text).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(res.text).toContain('<tender>');
    expect(res.text).toContain('<id>TND-IN-0001</id>');
    expect(res.text).toContain('</tender>');
  });

  it('GET /api/awards returns past awards', async () => {
    const res = await request(app).get('/api/awards');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(800);
  });

  it('GET /api/clauses returns procurement clauses', async () => {
    const res = await request(app).get('/api/clauses');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(50);
  });

  it('GET /api/policy-events returns policy events', async () => {
    const res = await request(app).get('/api/policy-events');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(10);
  });

  it('GET /api/stats/countries returns precomputed country statistics', async () => {
    const res = await request(app).get('/api/stats/countries');
    expect(res.status).toBe(200);
    expect(res.body.IN).toBeDefined();
    expect(res.body.IN.tendersCount).toBeGreaterThan(0);
  });

  it('handles ETag conditional caching (returns 304 on matching If-None-Match)', async () => {
    const first = await request(app).get('/api/countries');
    const etag = first.headers.etag;
    expect(etag).toBeDefined();

    const second = await request(app)
      .get('/api/countries')
      .set('If-None-Match', etag);

    expect(second.status).toBe(304);
  });
});
