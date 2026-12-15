import { afterEach, expect, it, vi } from 'vitest';
import { executeProbe } from './probeService.js';
import { resumeMonitor } from './monitorService.js';

const db = vi.hoisted(() => ({
  monitor: { findUnique: vi.fn(), update: vi.fn() },
  incident: { findFirst: vi.fn(), create: vi.fn(), updateMany: vi.fn() },
  check: { create: vi.fn() },
  $transaction: vi.fn(),
}));
vi.mock('../lib/prisma.js', () => ({ prisma: db }));
vi.mock('../lib/logger.js', () => ({ logger: { info: vi.fn(), error: vi.fn() } }));
vi.mock('../lib/ssrfGuard.js', () => ({ validateUrlAgainstSsrf: vi.fn() }));
afterEach(() => { vi.unstubAllGlobals(); });

it('counts the triggering failures, then waits for two successes after a pause', async () => {
  let monitor = {
    id: 'service', userId: 'owner', isActive: true, status: 'UP',
    expectedStatusMin: 200, expectedStatusMax: 399, timeoutMs: 5000,
    consecutiveFailures: 0, consecutiveSuccesses: 0,
  };
  db.$transaction.mockImplementation(run => run(db));
  db.monitor.findUnique.mockImplementation(() => monitor);
  db.monitor.update.mockImplementation(({ data }) => (monitor = { ...monitor, ...data }));
  const fetchMock = vi.fn().mockResolvedValue({ status: 503 });
  vi.stubGlobal('fetch', fetchMock);
  await executeProbe('service');
  await executeProbe('service');
  expect(db.incident.create).not.toHaveBeenCalled();
  await executeProbe('service');
  expect(monitor.status).toBe('DOWN');
  expect(db.incident.create.mock.calls[0][0].data).toMatchObject({
    failedChecksCount: 3, startedAt: db.check.create.mock.calls[2][0].data.checkedAt,
  });

  db.incident.findFirst.mockResolvedValue({ id: 'incident' });
  monitor = { ...monitor, status: 'PAUSED', isActive: false };
  fetchMock.mockResolvedValue({ status: 200 });
  await resumeMonitor('owner', 'service');
  await vi.waitFor(() => expect(monitor.consecutiveSuccesses).toBe(1));
  expect(monitor.status).toBe('DOWN');
  expect(db.incident.updateMany).not.toHaveBeenCalled();
  await executeProbe('service');
  expect(monitor.status).toBe('UP');
  expect(db.incident.updateMany.mock.calls[0][0]).toMatchObject({
    where: { monitorId: 'service', status: 'OPEN' },
    data: { status: 'RESOLVED', resolvedAt: db.check.create.mock.calls[4][0].data.checkedAt },
  });
});
