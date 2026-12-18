import { Prisma } from '@prisma/client';
import { historySamples } from './checkRetention.js';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import { MAX_MONITORS_PER_USER } from './monitorService.js';

export const slugSchema = z.string().trim().toLowerCase().min(1).max(64)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use letters, numbers and single hyphens.');

export const pageSchema = z.object({
  title: z.string().trim().min(1).max(100),
  description: z.string().trim().max(300),
  slug: slugSchema,
  isPublic: z.boolean(),
  monitorIds: z.array(z.string().uuid()).max(MAX_MONITORS_PER_USER),
}).strict().refine(p => !p.isPublic || p.monitorIds.length > 0, {
  message: 'Select at least one service to publish.',
});

const settings = {
  title: true, slug: true, description: true, isPublic: true,
  monitors: { select: { monitorId: true } },
} as const;

function formatSettings({ monitors, description, ...page }: {
  title: string; slug: string; description: string | null; isPublic: boolean;
  monitors: { monitorId: string }[];
}) {
  return { ...page, description: description ?? '', monitorIds: monitors.map(m => m.monitorId) };
}

export async function getSettings(userId: string) {
  const page = await prisma.statusPage.findUnique({ where: { userId }, select: settings });
  return page && formatSettings(page);
}

export async function saveSettings(userId: string, input: z.infer<typeof pageSchema>) {
  const { monitorIds, ...data } = input;
  if (data.slug === 'demo') throw new AppError('This address is reserved.', 409, 'SLUG_TAKEN');
  try {
    return await prisma.$transaction(async tx => {
      const count = await tx.monitor.count({ where: { userId, id: { in: monitorIds } } });
      if (count !== monitorIds.length) {
        throw new AppError('Select only your own available monitors.', 400, 'INVALID_SELECTION');
      }
      const create = monitorIds.map(monitorId => ({ monitorId }));
      const page = await tx.statusPage.upsert({
        where: { userId },
        create: { userId, ...data, monitors: { create } },
        update: { ...data, monitors: { deleteMany: {}, create } },
        select: settings,
      });
      return formatSettings(page);
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new AppError('This address is already taken.', 409, 'SLUG_TAKEN');
    }
    throw err;
  }
}

const DAY = 86_400_000;
type Day = { id: string; date: string; total: number; passed: number };
// Cache only counts. Recheck publication and membership on every request.
const historyCache = new Map<string, { expires: number; rows: Day[] }>();

async function dailyHistory(ids: string[], start: Date, now: Date) {
  if (!ids.length) return [];
  const key = JSON.stringify([start, ...ids]);
  const hit = historyCache.get(key);
  if (hit && hit.expires > now.getTime()) return hit.rows;
  const rows = await prisma.$queryRaw<Day[]>`
    SELECT monitor_id AS id, to_char(checked_at, 'YYYY-MM-DD') AS date,
           sum(total)::int AS total, sum(passed)::int AS passed
    FROM ${historySamples} WHERE monitor_id IN (${Prisma.join(ids)})
      AND checked_at >= ${start} AND checked_at <= ${now}
    GROUP BY monitor_id, 2`;
  if (historyCache.size >= 128) historyCache.delete(historyCache.keys().next().value!);
  historyCache.set(key, { rows, expires: now.getTime() + 30_000 });
  return rows;
}

export async function readStatus(where: { slug: string; isPublic: true } | { userId: string }) {
  const page = await prisma.statusPage.findFirst({
    where,
    select: {
      title: true, description: true, userId: true,
      monitors: { select: { monitor: { select: {
        id: true, userId: true, name: true, status: true,
      } } } },
    },
  });
  if (!page) throw new AppError('Status page not found.', 404, 'NOT_FOUND');
  const services = page.monitors.map(link => link.monitor)
    .filter(m => m.userId === page.userId).sort((a,b) => a.name.localeCompare(b.name));
  const ids = services.map(m => m.id);
  const now = new Date();
  const start = new Date(Math.floor(now.getTime() / DAY) * DAY - 29 * DAY);
  const dates = Array.from({ length: 30 }, (_, i) =>
    new Date(start.getTime() + i * DAY).toISOString().slice(0, 10));
  const [history, incidents] = await Promise.all([
    dailyHistory(ids, start, now),
    prisma.incident.findMany({
      where: { monitorId: { in: ids }, OR: [{ status: 'OPEN' }, { resolvedAt: { gte: start } }] },
      orderBy: [{ status: 'asc' }, { startedAt: 'desc' }], take: 10,
      select: { monitorId: true, startedAt: true, resolvedAt: true },
    }),
  ]);
  return {
    title: page.title, description: page.description, updatedAt: now, dates,
    monitors: services.map(({ id, name, status }) => {
      const rows = history.filter(row => row.id === id);
      const total = rows.reduce((sum, row) => sum + row.total, 0);
      const passed = rows.reduce((sum, row) => sum + row.passed, 0);
      return {
        name, status, uptime: total ? passed / total * 100 : null,
        days: dates.map(date => {
          const row = rows.find(r => r.date === date);
          return row ? row.passed / row.total * 100 : null;
        }),
      };
    }),
    incidents: incidents.map(({ monitorId, startedAt, resolvedAt }) => ({
      name: services.find(m => m.id === monitorId)!.name, startedAt, resolvedAt,
    })),
  };
}
