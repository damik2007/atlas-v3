// Bootstrap endpoint: provides current user profile, active company, saved IDs, and note counts in 1 call
import { Router } from 'express';
import { getRepo } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

export const bootstrapRouter = Router();

bootstrapRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const repo = getRepo();
    const userId = req.user.userId;

    const [user, companies, savedList, notesCount] = await Promise.all([
      repo.findUserById(userId),
      repo.findCompaniesByUserId(userId),
      repo.findSavedByUserId(userId),
      repo.countNotesByUserId(userId),
    ]);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const company = companies.length > 0 ? companies[0] : null;
    const savedIds = savedList.map((s) => s.tenderId);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role || 'Member',
        createdAt: user.createdAt,
      },
      company,
      companiesCount: companies.length,
      savedIds,
      notesCount,
    });
  } catch (err) {
    next(err);
  }
});
