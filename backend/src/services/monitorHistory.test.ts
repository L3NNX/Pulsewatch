import { expect, it, vi } from 'vitest';
import { historyWindow, monitorHistory } from './monitorHistory.js';

const query = vi.hoisted(() => vi.fn());
vi.mock('../lib/prisma.js', () => ({ prisma: { $queryRaw: query } }));

const end = new Date('2026-12-17T18:30:00Z');

it.each([
  ['24h', 24, 24],
  ['7d', 28, 168],
  ['30d', 30, 720],
] as const)('fills the entire %s period without inventing data', async (range, count, hours) => {
  query.mockResolvedValueOnce([]);
  const window = historyWindow(range, end);
  const history = await monitorHistory('test', window);
  expect(history.total).toBe(0);
  expect(history.uptime).toBeNull();
  expect(history.responseTimeMs).toBeNull();
  expect(history.points).toHaveLength(count);
  expect(history.points[0]?.from.getTime()).toBe(end.getTime() - hours * 3600000);
  expect(history.points.at(-1)?.to).toEqual(end);
});

it('weights totals by check count and excludes missing durations from the mean', async () => {
  query.mockResolvedValueOnce([
    { slot: 23, total: 3, passed: 3, timed: 3, elapsed: 1200 },
    { slot: 0, total: 1, passed: 0, timed: 0, elapsed: 0 },
    { slot: 4, total: 1, passed: 1, timed: 1, elapsed: 100 },
  ]);
  const history = await monitorHistory('test', historyWindow('24h', end));
  expect(history).toMatchObject({ total: 5, passed: 4, uptime: 80, responseTimeMs: 325 });
  expect(history.points[0]).toMatchObject({ uptime: 0, responseTimeMs: null });
  expect(history.points[1]?.uptime).toBeNull();
  expect(history.points[23]).toMatchObject({ uptime: 100, responseTimeMs: 400 });
});
