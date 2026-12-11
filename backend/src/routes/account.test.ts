import { beforeEach, expect, it, vi } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import { app } from '../app.js';

vi.mock('../config/env.js', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent', JWT_SECRET: 'test-only-account-session-signing-key' },
}));

const db = vi.hoisted(() => ({
  findUnique: vi.fn(),
  update: vi.fn(),
  updateMany: vi.fn(),
}));
vi.mock('../lib/prisma.js', () => ({ prisma: { user: db } }));

const credentials = { email: 'user@example.com', password: 'old password' };
const change = { currentPassword: credentials.password, newPassword: 'a different password' };
let cookie: string;

beforeEach(async () => {
  vi.clearAllMocks();
  const user = {
    id: 'account-1', name: 'Alex', email: credentials.email,
    createdAt: new Date(), passwordHash: await bcrypt.hash(credentials.password, 4),
  };
  db.findUnique.mockImplementation(() => ({ ...user }));
  db.update.mockImplementation(({ where, data, select }) => {
    expect(where).toEqual({ id: user.id });
    Object.assign(user, data);
    return Object.fromEntries(Object.entries(user).filter(([key]) => select[key]));
  });
  db.updateMany.mockImplementation(({ where, data }) => {
    expect(where).toEqual({ id: user.id, passwordHash: user.passwordHash });
    Object.assign(user, data);
    return { count: 1 };
  });
  const login = await request(app).post('/api/auth/login').send(credentials).expect(200);
  cookie = login.get('Set-Cookie')![0]!.split(';')[0]!;
});

function patch(path: string, data: object) {
  return request(app).patch('/api/auth/' + path).set('Cookie', cookie).send(data);
}

it('requires authentication on both settings routes', async () => {
  await request(app).patch('/api/auth/me').send({ name: 'New' }).expect(401);
  await request(app).patch('/api/auth/password').send(change).expect(401);
});

it('saves the trimmed name and keeps account secrets private', async () => {
  const saved = await patch('me', { name: '  Sam  ' }).expect(200);
  expect(saved.body.user.name).toBe('Sam');
  expect(saved.body.user.passwordHash).toBeUndefined();
  const profile = await request(app).get('/api/auth/me').set('Cookie', cookie).expect(200);
  expect(profile.body).toEqual(saved.body);
});

it('rejects blank names and attempts to overwrite other fields', async () => {
  await patch('me', { name: '   ' }).expect(400);
  await patch('me', { name: 'Other', email: 'other@example.com' }).expect(400);
  expect(db.update).not.toHaveBeenCalled();
});

it('rejects incorrect, reused, short and oversized passwords', async () => {
  await patch('password', { ...change, currentPassword: 'wrong' }).expect(400);
  await patch('password', { ...change, newPassword: credentials.password }).expect(400);
  await patch('password', { ...change, newPassword: 'short' }).expect(400);
  await patch('password', { ...change, newPassword: 'x'.repeat(73) }).expect(400);
  expect(db.updateMany).not.toHaveBeenCalled();
});

it('rotates the session and only accepts the new password', async () => {
  const saved = await patch('password', change).expect(200);
  const fresh = saved.get('Set-Cookie')![0]!.split(';')[0]!;
  await request(app).get('/api/auth/me').set('Cookie', cookie).expect(401);
  await request(app).get('/api/auth/me').set('Cookie', fresh).expect(200);
  await request(app).post('/api/auth/login').send(credentials).expect(401);
  await request(app).post('/api/auth/login')
    .send({ ...credentials, password: change.newPassword }).expect(200);
});
