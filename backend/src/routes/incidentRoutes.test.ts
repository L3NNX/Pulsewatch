import request from 'supertest';
import { beforeEach, expect, it, vi } from 'vitest';
import { app } from '../app.js';

vi.mock('../config/env.js', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent', JWT_SECRET: 'incident-test-only-secret' },
}));
vi.mock('../middleware/authMiddleware.js', () => ({
  requireAuth(req: any, res: any, next: () => void) {
    if (!req.headers.authorization) return res.sendStatus(401);
    req.user = { id: 'owner' };
    next();
  },
}));
const db = vi.hoisted(() => ({
  incident: { findFirst: vi.fn(), groupBy: vi.fn(), findMany: vi.fn(), count: vi.fn() },
  monitor: { findMany: vi.fn() },
  check: { findMany: vi.fn() },
}));
vi.mock('../lib/prisma.js', () => ({ prisma: db }));

const id = 'f858166d-d9eb-44b5-be12-42fc87e33334';
const get = (suffix = '') => request(app).get('/api/incidents' + suffix).set('Authorization', 'test');

beforeEach(() => { vi.clearAllMocks(); });

it('rejects invalid filters and unauthenticated requests', async () => {
  await request(app).get('/api/incidents').expect(401);
  await get('?page=0').expect(400);
  await get('?status=UNKNOWN').expect(400);
  expect(db.incident.findMany).not.toHaveBeenCalled();
});

it('scopes counts, monitor options and filtered pages to the current account', async () => {
  db.monitor.findMany.mockResolvedValue([]);
  db.incident.groupBy.mockResolvedValue([{ status: 'RESOLVED', _count: 42 }]);
  db.incident.count.mockResolvedValue(11);
  db.incident.findMany.mockResolvedValue([]);
  const { body } = await get('?status=RESOLVED&page=9&search=api&monitorId=' + id).expect(200);
  expect(body).toMatchObject({ page: 2, pages: 2, matched: 11, counts: { OPEN: 0, RESOLVED: 42 } });
  const owner = { monitor: { userId: 'owner' } };
  expect(db.monitor.findMany.mock.calls[0][0].where).toEqual(owner.monitor);
  expect(db.incident.groupBy.mock.calls[0][0].where).toEqual(owner);
  const args = db.incident.findMany.mock.calls[0][0];
  expect(args).toMatchObject({ skip: 10, take: 10, where: { ...owner, monitorId: id, status: 'RESOLVED' } });
  expect(args.where.OR).toHaveLength(2);
  expect(db.incident.count.mock.calls[0][0].where).toEqual(args.where);
});

it('does not load checks when the incident is outside the account', async () => {
  db.incident.findFirst.mockResolvedValue(null);
  await get('/' + id).expect(404);
  expect(db.incident.findFirst.mock.calls[0][0].where).toEqual({ id, monitor: { userId: 'owner' } });
  expect(db.check.findMany).not.toHaveBeenCalled();
});

it('limits the timeline to the incident and its monitor', async () => {
  const startedAt = new Date(1000);
  const resolvedAt = new Date(2000);
  db.incident.findFirst.mockResolvedValue({ monitorId: id, startedAt, resolvedAt });
  db.check.findMany.mockResolvedValue([]);
  await get('/' + id).expect(200);
  expect(db.check.findMany.mock.calls[0][0]).toMatchObject({
    where: { monitorId: id, checkedAt: { gte: startedAt, lte: resolvedAt } },
    take: 10,
  });
});
