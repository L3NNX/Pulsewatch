import { Router } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();
const filters = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  status: z.enum(['OPEN', 'RESOLVED']).optional(),
  monitorId: z.string().uuid().optional(),
  search: z.string().trim().max(100).default(''),
});
const pageSize = 10;
const fields = {
  id: true, monitorId: true, status: true, cause: true, startedAt: true, resolvedAt: true,
  failedChecksCount: true, aiSummary: true, summarySource: true,
  monitor: { select: { name: true } },
} as const;

router.use(requireAuth);
router.use((_req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

router.get('/', async (req, res, next) => {
  try {
    const { page: requested, search, status, monitorId } = filters.parse(req.query);
    const userId = req.user!.id;
    const owner = { monitor: { userId } };
    const where: Prisma.IncidentWhereInput = { ...owner, status, monitorId };
    if (search) {
      const contains = search.replace(/[\\%_]/g, '\\$&');
      where.OR = [
        { cause: { contains, mode: 'insensitive' } },
        { monitor: { name: { contains, mode: 'insensitive' } } },
      ];
    }
    const [monitors, totals, matched] = await Promise.all([
      prisma.monitor.findMany({ where: { userId }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
      prisma.incident.groupBy({ by: ['status'], where: owner, _count: true }),
      prisma.incident.count({ where }),
    ]);
    const pages = Math.max(1, Math.ceil(matched / pageSize));
    const page = Math.min(requested, pages);
    const incidents = await prisma.incident.findMany({
      where,
      select: fields,
      orderBy: [{ status: 'asc' }, { startedAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    const counts = { OPEN: 0, RESOLVED: 0 };
    for (const row of totals) counts[row.status] = row._count;
    res.json({ incidents, monitors, counts, matched, page, pages });
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const incident = await prisma.incident.findFirst({
      where: { id, monitor: { userId: req.user!.id } },
      select: fields,
    });
    if (!incident) throw new AppError('Incident not found.', 404, 'NOT_FOUND');
    const checks = await prisma.check.findMany({
      where: {
        monitorId: incident.monitorId,
        checkedAt: { gte: incident.startedAt, lte: incident.resolvedAt ?? new Date() },
      },
      select: { checkedAt: true, isSuccess: true, statusCode: true, responseTimeMs: true, errorType: true },
      orderBy: { checkedAt: 'desc' },
      take: 10,
    });
    res.json({ incident, checks });
  } catch (err) { next(err); }
});

export default router;
