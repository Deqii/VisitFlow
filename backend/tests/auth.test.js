import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createTestContext, loginAs } from './helpers.js';
import { COOKIE_NAME, JWT_SECRET } from '../src/config.js';

describe('auth', () => {
  it('signs in with valid credentials and sets an httpOnly lax cookie', async () => {
    const { app } = createTestContext();

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'budi@visitflow.test', password: 'sales1234' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      user: { id: 1, name: 'Budi', email: 'budi@visitflow.test' },
    });

    const cookie = res.headers['set-cookie'].find((value) =>
      value.startsWith(`${COOKIE_NAME}=`)
    );
    expect(cookie).toBeDefined();
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\//i);
  });

  it('matches the email case-insensitively', async () => {
    const { app } = createTestContext();

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'BUDI@VISITFLOW.TEST', password: 'sales1234' });

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(1);
  });

  it('rejects a wrong password with 401 INVALID_CREDENTIALS', async () => {
    const { app } = createTestContext();

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'budi@visitflow.test', password: 'wrong-password' });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      error: {
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password. Try again.',
      },
    });
  });

  it('rejects an unknown email with 401 INVALID_CREDENTIALS', async () => {
    const { app } = createTestContext();

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@visitflow.test', password: 'sales1234' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('rejects empty credentials with 400 validation fields', async () => {
    const { app } = createTestContext();

    const res = await request(app).post('/api/auth/login').send({ email: '', password: '' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Object.keys(res.body.error.fields).sort()).toEqual(['email', 'password']);
  });

  it('clears the cookie on logout', async () => {
    const { app } = createTestContext();

    const res = await request(app).post('/api/auth/logout');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    const cookie = res.headers['set-cookie'].find((value) =>
      value.startsWith(`${COOKIE_NAME}=`)
    );
    expect(cookie).toMatch(/Expires=Thu, 01 Jan 1970/i);
  });

  it('clears the session so the user is signed out', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const before = await agent.get('/api/auth/me');
    expect(before.status).toBe(200);

    const logout = await agent.post('/api/auth/logout');
    expect(logout.status).toBe(200);

    const after = await agent.get('/api/auth/me');
    expect(after.status).toBe(401);
    expect(after.body.error.code).toBe('UNAUTHORIZED');
  });

  it.each(['/api/auth/me', '/api/activities', '/api/entities'])(
    'rejects unauthenticated requests to %s',
    async (path) => {
      const { app } = createTestContext();

      const res = await request(app).get(path);

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    }
  );

  it('returns the signed-in user from GET /api/auth/me', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app, 'sari@visitflow.test');

    const res = await agent.get('/api/auth/me');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      user: { id: 2, name: 'Sari', email: 'sari@visitflow.test' },
    });
  });

  it('rejects GET /api/auth/me without a cookie', async () => {
    const { app } = createTestContext();

    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Your session has ended. Please sign in again.',
      },
    });
  });

  it('rejects a malformed token', async () => {
    const { app } = createTestContext();

    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${COOKIE_NAME}=not-a-token`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects an expired token', async () => {
    const { app } = createTestContext();
    const token = jwt.sign(
      { sub: '1', name: 'Budi', email: 'budi@visitflow.test' },
      JWT_SECRET,
      { expiresIn: '-1s' }
    );

    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${COOKIE_NAME}=${token}`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});
