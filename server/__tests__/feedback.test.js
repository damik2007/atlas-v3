import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { memoryRepo } from '../repos/memoryRepo.js';
import { EXPORT_KEY } from '../config.js';

describe('Feedback Survey API (Phase 3b)', () => {
  beforeEach(async () => {
    await memoryRepo.clearAll();
  });

  const validPayload = {
    clientId: 'test-client-uuid-001',
    q1: 5,
    q2: 4,
    q3: 5,
    q4: 4,
    q5: 5,
    comment: 'The fastest tender assessment platform I have ever used in college demo.',
    role: 'student',
  };

  it('accepts valid feedback submission and returns 201', async () => {
    const res = await request(app)
      .post('/api/feedback')
      .send(validPayload);

    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
    expect(res.body.id).toBeDefined();
    expect(res.body.message).toMatch(/Feedback received successfully/i);
  });

  it('rejects spam submission when honeypot field is filled', async () => {
    const res = await request(app)
      .post('/api/feedback')
      .send({
        ...validPayload,
        clientId: 'test-client-spam-001',
        website: 'http://spam-promoter-bot.com',
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Spam detected/i);
  });

  it('rejects duplicate feedback submission from the same client id with 409', async () => {
    const res1 = await request(app)
      .post('/api/feedback')
      .send(validPayload);
    expect(res1.status).toBe(201);

    const res2 = await request(app)
      .post('/api/feedback')
      .send(validPayload);
    expect(res2.status).toBe(409);
    expect(res2.body.error).toMatch(/already submitted/i);
  });

  it('validates ratings are within range 1 to 5', async () => {
    const res = await request(app)
      .post('/api/feedback')
      .send({
        ...validPayload,
        clientId: 'test-client-invalid-range',
        q1: 10,
      });

    expect(res.status).toBe(400);
  });

  it('GET /api/feedback/summary returns aggregate metrics and counts', async () => {
    await request(app).post('/api/feedback').send({
      clientId: 'client-1111111111',
      q1: 5,
      q2: 5,
      q3: 5,
      q4: 5,
      q5: 5,
      role: 'student',
    });

    await request(app).post('/api/feedback').send({
      clientId: 'client-2222222222',
      q1: 3,
      q2: 3,
      q3: 3,
      q4: 3,
      q5: 3,
      role: 'faculty',
    });

    const res = await request(app).get('/api/feedback/summary');
    expect(res.status).toBe(200);
    expect(res.body.n).toBe(2);
    expect(res.body.averages.q1).toBe(4);
    expect(res.body.overall).toBe(4);
    expect(res.body.distribution.q1).toBeDefined();
  });

  it('GET /api/feedback/export rejects requests without valid x-export-key with 401', async () => {
    const resNoKey = await request(app).get('/api/feedback/export');
    expect(resNoKey.status).toBe(401);

    const resWrongKey = await request(app)
      .get('/api/feedback/export')
      .set('x-export-key', 'wrong-key-value');
    expect(resWrongKey.status).toBe(401);
  });

  it('GET /api/feedback/export returns raw feedback records when correct x-export-key is supplied', async () => {
    await request(app).post('/api/feedback').send(validPayload);

    const res = await request(app)
      .get('/api/feedback/export')
      .set('x-export-key', EXPORT_KEY);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(1);
    expect(res.body[0].clientIdHash).toBeDefined();
    expect(res.body[0].comment).toBe(validPayload.comment);
  });
});
