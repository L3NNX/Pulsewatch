import { expect, it, vi } from 'vitest';
import { runDailyCleanup } from './checkRetention.js';

const execute = vi.hoisted(() => vi.fn());
vi.mock('../lib/prisma.js', () => ({ prisma: { $executeRaw: execute } }));

it('runs once per UTC day, catches up on startup and retries failures', async () => {
  const midnight = Date.parse('2026-12-19T00:00:00Z');
  await runDailyCleanup(midnight - 60_000);
  await runDailyCleanup(midnight - 1);
  expect(execute).toHaveBeenCalledTimes(1);
  execute.mockRejectedValueOnce(new Error('offline'));
  await expect(runDailyCleanup(midnight)).rejects.toThrow('offline');
  await runDailyCleanup(midnight + 60_000);
  await runDailyCleanup(midnight + 120_000);
  expect(execute).toHaveBeenCalledTimes(3);
  const oldest = new Date('2026-11-19T00:00:00Z');
  expect(execute).toHaveBeenLastCalledWith(expect.anything(),
    new Date('2026-12-18T00:00:00Z'), oldest, oldest);
});
