// Saved tenders CRUD endpoints
import { Router } from 'express';
import { getRepo } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { savedSchema } from '../middleware/schemas.js';
import { getTender } from '../../src/data/index.js';

export const savedRouter = Router();

savedRouter.use(requireAuth);

savedRouter.get('/', async (req, res, next) => {
  try {
    const repo = getRepo();
    const savedList = await repo.findSavedByUserId(req.user.userId);
    const enriched = savedList.map((item) => ({
      ...item,
      tender: getTender(item.tenderId) || null,
    }));
    res.json(enriched);
  } catch (err) {
    next(err);
  }
});

savedRouter.post('/', validate(savedSchema), async (req, res, next) => {
  try {
    const { tenderId } = req.body;
    const tender = getTender(tenderId);
    if (!tender) {
      return res.status(422).json({ error: `Tender "${tenderId}" does not exist in catalog`, code: 'UNKNOWN_TENDER' });
    }

    const repo = getRepo();
    const saved = await repo.saveTender(req.user.userId, tenderId);
    res.status(201).json({
      ...saved,
      tender,
    });
  } catch (err) {
    if (err.code === 'ALREADY_SAVED') {
      return res.status(409).json({ error: 'Tender is already saved in your shortlist', code: 'ALREADY_SAVED' });
    }
    next(err);
  }
});

savedRouter.delete('/:tenderId', async (req, res, next) => {
  try {
    const repo = getRepo();
    const ok = await repo.deleteSavedTender(req.user.userId, req.params.tenderId);
    if (!ok) {
      return res.status(404).json({ error: 'Saved tender not found' });
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});
