import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { AppError } from '../middleware/errorHandler.js';
import { getSettings, pageSchema, readStatus, saveSettings, slugSchema } from '../services/statusPageService.js';

const router = Router();

router.get('/status-page', requireAuth, async (req, res, next) => {
  try {
    res.set('Cache-Control', 'private, no-store');
    const userId = req.user!.id;
    if (req.query.preview === 'true') {
      res.json(await readStatus({ userId }));
    } else {
      res.json({ page: await getSettings(userId) });
    }
  } catch (err) { next(err); }
});

router.put('/status-page', requireAuth, async (req, res, next) => {
  try {
    if (req.user!.email === 'demo@pulsewatch.dev') {
      throw new AppError('The shared demo page is read-only.', 403, 'DEMO_ACCOUNT');
    }
    res.json({ page: await saveSettings(req.user!.id, pageSchema.parse(req.body)) });
  } catch (err) { next(err); }
});

router.get('/public/status/:slug', async (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  try {
    const slug = slugSchema.safeParse(req.params.slug);
    if (!slug.success) throw new AppError('Status page not found.', 404, 'NOT_FOUND');
    res.json(await readStatus({ slug: slug.data, isPublic: true }));
  } catch (err) {
    if (err instanceof AppError) return next(err);
    next(new AppError('Status temporarily unavailable.', 503, 'UNAVAILABLE'));
  }
});

export default router;
