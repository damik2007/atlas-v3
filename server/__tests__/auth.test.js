import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { memoryRepo } from '../repos/memoryRepo.js';

describe('Auth API (/api/auth)', () => {
  beforeEach(async () => {
    await memoryRepo.clearAll();
  });

  it('registers a new user and returns JWT token and user profile', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test.user@example.com',
        name: 'Test Engineer',
        password: 'Password123!',
      });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user).toMatchObject({
      email: 'test.user@example.com',
      name: 'Test Engineer',
    });
  });

  it('rejects duplicate email registrations with 409', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ email: 'dup@example.com', name: 'User 1', password: 'Password123!' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'dup@example.com', name: 'User 2', password: 'Password123!' });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('already exists');
  });

  it('enforces password policy (at least 8 chars, letter + number)', async () => {
    const short = await request(app)
      .post('/api/auth/register')
      .send({ email: 'bad@example.com', name: 'Bad', password: 'Pass1' });
    expect(short.status).toBe(400);

    const noNum = await request(app)
      .post('/api/auth/register')
      .send({ email: 'bad@example.com', name: 'Bad', password: 'PasswordOnly' });
    expect(noNum.status).toBe(400);

    const noLetter = await request(app)
      .post('/api/auth/register')
      .send({ email: 'bad@example.com', name: 'Bad', password: '1234567890' });
    expect(noLetter.status).toBe(400);
  });

  it('logs in an existing user with correct credentials', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ email: 'login@example.com', name: 'Login User', password: 'Password123!' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@example.com', password: 'Password123!' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user.email).toBe('login@example.com');
  });

  it('rejects wrong password with generic error (timing safe)', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ email: 'secure@example.com', name: 'Secure User', password: 'Password123!' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'secure@example.com', password: 'WrongPassword99!' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  it('rejects unknown email with identical generic error', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nonexistent@example.com', password: 'AnyPassword123!' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  it('GET /api/auth/me returns current user when valid Bearer token provided', async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ email: 'me@example.com', name: 'Me User', password: 'Password123!' });

    const token = reg.body.token;

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('me@example.com');
  });

  it('GET /api/auth/me rejects request without token with 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('GET /api/auth/me rejects invalid or tampered token with 401', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.tampered.token');
    expect(res.status).toBe(401);
  });

  it('POST /api/auth/logout returns 204', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(204);
  });

  it('POST /api/auth/change-password updates password and verifies new password', async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ email: 'pwd@example.com', name: 'Pwd User', password: 'OldPassword123!' });
    const token = reg.body.token;

    const change = await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'OldPassword123!', newPassword: 'NewPassword999!' });

    expect(change.status).toBe(200);

    // Verify login with new password
    const loginNew = await request(app)
      .post('/api/auth/login')
      .send({ email: 'pwd@example.com', password: 'NewPassword999!' });
    expect(loginNew.status).toBe(200);

    // Verify old password fails
    const loginOld = await request(app)
      .post('/api/auth/login')
      .send({ email: 'pwd@example.com', password: 'OldPassword123!' });
    expect(loginOld.status).toBe(401);
  });
});
