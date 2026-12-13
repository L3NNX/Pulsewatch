import { prisma } from '../lib/prisma.js';

const HOUR = 3_600_000;
const windows = {
  '24h': { count: 24, width: HOUR },
  '7d': { count: 28, width: 6 * HOUR },
  '30d': { count: 30, width: 24 * HOUR },
};

export type HistoryRange = keyof typeof windows;

type Bucket = {
  slot: number;
  total: number;
  passed: number;
  timed: number;
  elapsed: number;
};

function metrics({ total, passed, timed, elapsed }: Omit<Bucket, 'slot'>) {
  return {
    total,
    passed,
    uptime: total ? 100 * passed / total : null,
    responseTimeMs: timed ? Math.round(elapsed / timed) : null,
  };
}

export function historyWindow(range: HistoryRange, end = new Date()) {
  const { count, width } = windows[range];
  return { count, width, end, start: new Date(end.getTime() - count * width) };
}

export async function monitorHistory(monitorId: string, window: ReturnType<typeof historyWindow>) {
  const { count, width, start, end } = window;
  // Use half-open intervals so every check contributes to exactly one interval.
  const rows = await prisma.$queryRaw<Bucket[]>`
    SELECT floor((extract(epoch FROM checked_at) * 1000 - ${start.getTime()}) / ${width})::int AS slot,
           count(*)::int AS total,
           count(*) FILTER (WHERE is_success)::int AS passed,
           count(response_time_ms)::int AS timed,
           coalesce(sum(response_time_ms), 0)::float8 AS elapsed
    FROM checks
    WHERE monitor_id = ${monitorId} AND checked_at >= ${start} AND checked_at < ${end}
    GROUP BY 1`;

  const empty = { total: 0, passed: 0, timed: 0, elapsed: 0 };
  const totals = rows.reduce((sum, row) => ({
    total: sum.total + row.total,
    passed: sum.passed + row.passed,
    timed: sum.timed + row.timed,
    elapsed: sum.elapsed + row.elapsed,
  }), empty);
  const bySlot = new Map(rows.map(row => [row.slot, row]));
  return {
    ...metrics(totals),
    points: Array.from({ length: count }, (_, slot) => ({
      from: new Date(start.getTime() + slot * width),
      to: new Date(start.getTime() + (slot + 1) * width),
      ...metrics(bySlot.get(slot) ?? empty),
    })),
  };
}
