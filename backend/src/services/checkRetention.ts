import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

const DAY = 86_400_000;

// Both history views read one snapshot, even during the daily transfer.
export const historySamples = Prisma.sql`(
  SELECT monitor_id, checked_at, 1 AS total, is_success::int AS passed,
         (response_time_ms IS NOT NULL)::int AS timed, coalesce(response_time_ms, 0) AS elapsed
  FROM checks
  UNION ALL
  SELECT monitor_id, checked_at, total, passed, timed, elapsed FROM check_hours
) AS samples`;

export async function compactChecks(midnight: number, db: Prisma.TransactionClient = prisma) {
  const cutoff = new Date(midnight - DAY);
  const oldest = new Date(midnight - 30 * DAY);
  // DELETE RETURNING makes retries and concurrent runs safe. An insert failure
  // rolls back the deletion, and late arrivals add to the existing hour.
  return db.$executeRaw`
    WITH moved AS (
      DELETE FROM checks WHERE checked_at < ${cutoff}
      RETURNING monitor_id, checked_at, is_success, response_time_ms
    ), expired AS (
      DELETE FROM check_hours WHERE checked_at < ${oldest}
    )
    INSERT INTO check_hours (monitor_id, checked_at, total, passed, timed, elapsed)
    SELECT monitor_id, date_trunc('hour', checked_at), count(*),
           count(*) FILTER (WHERE is_success), count(response_time_ms),
           coalesce(sum(response_time_ms), 0)
    FROM moved WHERE checked_at >= ${oldest}
    GROUP BY 1, 2
    ON CONFLICT (monitor_id, checked_at) DO UPDATE SET
      total = check_hours.total + excluded.total,
      passed = check_hours.passed + excluded.passed,
      timed = check_hours.timed + excluded.timed,
      elapsed = check_hours.elapsed + excluded.elapsed`;
}

let lastRun = -1;
export async function runDailyCleanup(now = Date.now()) {
  const midnight = Math.floor(now / DAY) * DAY;
  if (midnight <= lastRun) return;
  lastRun = midnight;
  try {
    await compactChecks(midnight);
  } catch (error) {
    lastRun = -1;
    throw error;
  }
}
