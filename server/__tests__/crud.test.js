import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { memoryRepo } from '../repos/memoryRepo.js';

describe('CRUD Operations (Companies, Notes, Saved, Bootstrap)', () => {
  let token, user;

  beforeEach(async () => {
    await memoryRepo.clearAll();

    const reg = await request(app)
      .post('/api/auth/register')
      .send({ email: 'crud.user@example.com', name: 'CRUD User', password: 'Password123!' });
    token = reg.body.token;
    user = reg.body.user;
  });

  // --- Companies ---
  it('creates, reads, updates (PUT/PATCH), and deletes a company', async () => {
    // Create
    const create = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Tech Innovations Private Limited',
        country: 'IN',
        yearsInBusiness: 6,
        sectors: ['it_software'],
      });
    expect(create.status).toBe(201);
    const coId = create.body.id;

    // Read by id
    const read = await request(app)
      .get(`/api/companies/${coId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(read.status).toBe(200);
    expect(read.body.name).toBe('Tech Innovations Private Limited');

    // Full update (PUT)
    const putRes = await request(app)
      .put(`/api/companies/${coId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Tech Innovations Enterprise Ltd',
        country: 'IN',
        yearsInBusiness: 7,
        sectors: ['it_software', 'telecom'],
      });
    expect(putRes.status).toBe(200);
    expect(putRes.body.name).toBe('Tech Innovations Enterprise Ltd');

    // Partial update (PATCH)
    const patchRes = await request(app)
      .patch(`/api/companies/${coId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ isMSME: true });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.isMSME).toBe(true);

    // Delete
    const delRes = await request(app)
      .delete(`/api/companies/${coId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(204);

    // Verify deleted
    const check = await request(app)
      .get(`/api/companies/${coId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(check.status).toBe(404);
  });

  it('enforces maximum 5 companies limit per user (422 LIMIT_REACHED)', async () => {
    // Note: register creates 1 default company
    // Create 4 more companies to reach 5
    for (let i = 2; i <= 5; i++) {
      const res = await request(app)
        .post('/api/companies')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: `Company ${i}`, country: 'IN', yearsInBusiness: 2 });
      expect(res.status).toBe(201);
    }

    // Attempting 6th company must fail
    const over = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Company 6 (Excess)', country: 'IN', yearsInBusiness: 2 });

    expect(over.status).toBe(422);
    expect(over.body.code).toBe('LIMIT_REACHED');
  });

  // --- Notes ---
  it('creates, lists, updates, and deletes notes for a tender', async () => {
    // Create note for valid tender
    const create = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({ tenderId: 'TND-IN-0001', text: 'Important requirement: ISO 27001 certificate needed' });

    expect(create.status).toBe(201);
    const noteId = create.body.id;

    // List notes
    const list = await request(app)
      .get('/api/notes?tenderId=TND-IN-0001')
      .set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].text).toContain('ISO 27001');

    // Update note
    const update = await request(app)
      .put(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'Updated: ISO 27001 certificate acquired and verified' });
    expect(update.status).toBe(200);
    expect(update.body.text).toContain('acquired and verified');

    // Delete note
    const del = await request(app)
      .delete(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(204);

    // List is empty
    const emptyList = await request(app)
      .get('/api/notes?tenderId=TND-IN-0001')
      .set('Authorization', `Bearer ${token}`);
    expect(emptyList.body).toHaveLength(0);
  });

  it('rejects note creation for non-existent tender (422 UNKNOWN_TENDER)', async () => {
    const res = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({ tenderId: 'NONEXISTENT-TENDER-999', text: 'Some notes' });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('UNKNOWN_TENDER');
  });

  it('rejects empty or excessively long note text (>1000 chars)', async () => {
    const empty = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({ tenderId: 'TND-IN-0001', text: '' });
    expect(empty.status).toBe(400);

    const tooLong = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({ tenderId: 'TND-IN-0001', text: 'A'.repeat(1001) });
    expect(tooLong.status).toBe(400);
  });

  // --- Saved Tenders ---
  it('saves tender, enriches details, prevents duplicates (409), and deletes', async () => {
    // Save tender
    const save = await request(app)
      .post('/api/saved')
      .set('Authorization', `Bearer ${token}`)
      .send({ tenderId: 'TND-IN-0001' });

    expect(save.status).toBe(201);
    expect(save.body.tenderId).toBe('TND-IN-0001');
    expect(save.body.tender.title).toBeDefined();

    // Duplicate save rejected
    const dup = await request(app)
      .post('/api/saved')
      .set('Authorization', `Bearer ${token}`)
      .send({ tenderId: 'TND-IN-0001' });

    expect(dup.status).toBe(409);
    expect(dup.body.code).toBe('ALREADY_SAVED');

    // List saved
    const list = await request(app)
      .get('/api/saved')
      .set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].tender.id).toBe('TND-IN-0001');

    // Delete
    const del = await request(app)
      .delete('/api/saved/TND-IN-0001')
      .set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(204);

    // List empty
    const listAfter = await request(app)
      .get('/api/saved')
      .set('Authorization', `Bearer ${token}`);
    expect(listAfter.body).toHaveLength(0);
  });

  // --- Bootstrap ---
  it('GET /api/bootstrap returns user profile, active company, saved IDs, and notes count in one call', async () => {
    await request(app)
      .post('/api/saved')
      .set('Authorization', `Bearer ${token}`)
      .send({ tenderId: 'TND-IN-0001' });

    await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({ tenderId: 'TND-IN-0001', text: 'Note for bootstrap test' });

    const res = await request(app)
      .get('/api/bootstrap')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('crud.user@example.com');
    expect(res.body.company).toBeDefined();
    expect(res.body.savedIds).toEqual(['TND-IN-0001']);
    expect(res.body.notesCount).toBe(1);
  });
});
