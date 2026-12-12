import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { db } from '../src/db.js';
import { createApp } from '../src/app.js';
import { requireAuth, requireRole } from '../src/middleware/auth.js';
import { errorHandler } from '../src/middleware/errors.js';
import { seedDb, loginAs } from './helpers.js';

const app = createApp();

describe('auth', () => {
  beforeAll(() => seedDb(), 60000);
  afterAll(() => db.end());

  it('refuses to start without JWT_SECRET, instead of failing every login', () => {
    const saved = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;
    try {
      expect(() => createApp()).toThrow(/JWT_SECRET/);
    } finally {
      process.env.JWT_SECRET = saved;
    }
  });

  it('health check answers without a token', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
  });

  it('logs in with valid credentials and never returns the password hash', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'admin@axis.health', password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ id: 'USR-001', role: 'Admin', email: 'admin@axis.health' });
    expect(res.body.user.password_hash).toBeUndefined();
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('rejects a wrong password with 401 INVALID_CREDENTIALS', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'admin@axis.health', password: 'nope' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('INVALID_CREDENTIALS');
  });

  it('rejects a malformed login body with 400 VALIDATION', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'not-an-email' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION');
  });

  it('/me returns the user for a valid token', async () => {
    const token = await loginAs(app, 'Doctor');
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ role: 'Doctor', name: 'Dr. Sharma' });
  });

  it('/me without a token is 401 UNAUTHORIZED', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('UNAUTHORIZED');
  });

  it('/me with an expired token is 401', async () => {
    const token = jwt.sign({ sub: 'USR-001', role: 'Admin' }, process.env.JWT_SECRET, { expiresIn: -1 });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it('requireRole blocks other roles with 403 FORBIDDEN', async () => {
    const mini = express();
    mini.get('/admin-only', requireAuth, requireRole('Admin'), (req, res) => res.json({ ok: true }));
    mini.use(errorHandler);
    const reception = await loginAs(app, 'Receptionist');
    const admin = await loginAs(app, 'Admin');
    expect((await request(mini).get('/admin-only').set('Authorization', `Bearer ${reception}`)).status).toBe(403);
    expect((await request(mini).get('/admin-only').set('Authorization', `Bearer ${admin}`)).status).toBe(200);
  });

  it('unknown API routes are 404 NOT_FOUND', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('NOT_FOUND');
  });
});
