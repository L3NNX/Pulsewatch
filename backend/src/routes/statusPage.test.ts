import { beforeEach, expect, it, vi } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';

vi.mock('../config/env.js', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent', JWT_SECRET: 'test-only-status-page-signing-key' },
}));

const db = vi.hoisted(() => ({
  findFirst: vi.fn(),
  findMany: vi.fn(),
  history: vi.fn(),
}));
vi.mock('../lib/prisma.js', () => ({
  prisma: {
    statusPage: { findFirst: db.findFirst },
    incident: { findMany: db.findMany },
    $queryRaw: db.history,
  },
}));

beforeEach(() => vi.clearAllMocks());

it('protects the owner editor, preview and save routes', async () => {
  await request(app).get('/api/status-page').expect(401);
  await request(app).get('/api/status-page?preview=true').expect(401);
  await request(app).put('/api/status-page').send({}).expect(401);
});

it('only looks up published pages and hides missing or private slugs', async () => {
  db.findFirst.mockResolvedValue(null);
  await request(app).get('/api/public/status/private').expect(404);
  expect(db.findFirst).toHaveBeenCalledWith(expect.objectContaining({
    where: { slug: 'private', isPublic: true },
  }));
  expect(db.history).not.toHaveBeenCalled();
});

it('limits the public response to selected services, counts and incident times', async () => {
  const now = new Date();
  const monitor = { id: 'a', userId: 'owner', name: 'API', status: 'DOWN', url: 'secret' };
  db.findFirst.mockResolvedValue({
    title: 'My status', userId: 'owner', description: '',
    monitors: [{ monitor }, { monitor: { ...monitor, id: 'b', userId: 'another' } }],
  });
  db.history.mockResolvedValue([
    { id: 'a', date: now.toISOString().slice(0, 10), total: 4, passed: 3 },
  ]);
  db.findMany.mockResolvedValue([
    { monitorId: 'a', startedAt: now, resolvedAt: null, cause: 'private' },
  ]);
  const { body } = await request(app).get('/api/public/status/example').expect(200);
  expect(body.monitors).toEqual([{
    name: 'API', status: 'DOWN', uptime: 75, days: [...Array(29).fill(null), 75],
  }]);
  expect(body.incidents).toEqual([{ name: 'API', startedAt: now.toISOString(), resolvedAt: null }]);
  expect(db.findMany.mock.calls[0][0].where.monitorId.in).toEqual(['a']);
  expect(body.userId).toBeUndefined();
});
