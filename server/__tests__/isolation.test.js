import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { memoryRepo } from '../repos/memoryRepo.js';

describe('Multi-Tenant User Isolation', () => {
  let tokenA, tokenB, userA, userB;
  let companyA, noteA;

  beforeEach(async () => {
    await memoryRepo.clearAll();

    // Register User A
    const resA = await request(app)
      .post('/api/auth/register')
      .send({ email: 'user.a@example.com', name: 'User Alpha', password: 'PasswordA1!' });
    tokenA = resA.body.token;
    userA = resA.body.user;

    // Register User B
    const resB = await request(app)
      .post('/api/auth/register')
      .send({ email: 'user.b@example.com', name: 'User Beta', password: 'PasswordB1!' });
    tokenB = resB.body.token;
    userB = resB.body.user;

    // User A creates a company
    const compRes = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Alpha Solutions Ltd', country: 'IN', yearsInBusiness: 5 });
    companyA = compRes.body;

    // User A creates a note
    const noteRes = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ tenderId: 'TND-IN-0001', text: 'Confidential bid strategy for User A' });
    noteA = noteRes.body;

    // User A saves a tender
    await request(app)
      .post('/api/saved')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ tenderId: 'TND-IN-0001' });
  });

  it('User B CANNOT view User A company details', async () => {
    const res = await request(app)
      .get(`/api/companies/${companyA.id}`)
      .set('Authorization', `Bearer ${tokenB}`);

    expect(res.status).toBe(403);
  });

  it('User B CANNOT edit or overwrite User A company', async () => {
    const res = await request(app)
      .put(`/api/companies/${companyA.id}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ name: 'Hacked Alpha Name', country: 'IN', yearsInBusiness: 99 });

    expect(res.status).toBe(403);

    // Verify company in DB was unchanged
    const check = await request(app)
      .get(`/api/companies/${companyA.id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(check.body.name).toBe('Alpha Solutions Ltd');
  });

  it('User B CANNOT delete User A company', async () => {
    const res = await request(app)
      .delete(`/api/companies/${companyA.id}`)
      .set('Authorization', `Bearer ${tokenB}`);

    expect(res.status).toBe(403);

    const check = await request(app)
      .get(`/api/companies/${companyA.id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(check.status).toBe(200);
  });

  it('User B company list does NOT contain User A company', async () => {
    const res = await request(app)
      .get('/api/companies')
      .set('Authorization', `Bearer ${tokenB}`);

    const ids = res.body.map((c) => c.id);
    expect(ids).not.toContain(companyA.id);
  });

  it('User B CANNOT read User A private note', async () => {
    const res = await request(app)
      .get(`/api/notes/${noteA.id}`)
      .set('Authorization', `Bearer ${tokenB}`);

    expect(res.status).toBe(403);
  });

  it('User B CANNOT edit User A private note', async () => {
    const res = await request(app)
      .put(`/api/notes/${noteA.id}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ text: 'Tampered note text' });

    expect(res.status).toBe(403);
  });

  it('User B CANNOT delete User A private note', async () => {
    const res = await request(app)
      .delete(`/api/notes/${noteA.id}`)
      .set('Authorization', `Bearer ${tokenB}`);

    expect(res.status).toBe(403);
  });

  it('User B notes list does NOT contain User A notes', async () => {
    const res = await request(app)
      .get('/api/notes')
      .set('Authorization', `Bearer ${tokenB}`);

    const ids = res.body.map((n) => n.id);
    expect(ids).not.toContain(noteA.id);
  });

  it('User B saved tenders list does NOT contain User A saved tenders', async () => {
    const res = await request(app)
      .get('/api/saved')
      .set('Authorization', `Bearer ${tokenB}`);

    expect(res.body).toEqual([]);
  });
});
