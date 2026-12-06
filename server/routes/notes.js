// Notes CRUD endpoints
import { Router } from 'express';
import { getRepo } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { noteSchema, noteUpdateSchema } from '../middleware/schemas.js';
import { getTender } from '../../src/data/index.js';

export const notesRouter = Router();

notesRouter.use(requireAuth);

notesRouter.get('/', async (req, res, next) => {
  try {
    const repo = getRepo();
    const tenderId = req.query.tenderId ? String(req.query.tenderId) : null;
    const notes = await repo.findNotesByUserId(req.user.userId, tenderId);
    res.json(notes);
  } catch (err) {
    next(err);
  }
});

notesRouter.get('/:id', async (req, res, next) => {
  try {
    const repo = getRepo();
    const note = await repo.findNoteById(req.params.id);
    if (!note) {
      return res.status(404).json({ error: 'Note not found' });
    }
    if (note.userId !== req.user.userId) {
      return res.status(403).json({ error: 'Forbidden: you do not have permission to view this note' });
    }
    res.json(note);
  } catch (err) {
    next(err);
  }
});

notesRouter.post('/', validate(noteSchema), async (req, res, next) => {
  try {
    const { tenderId, text } = req.body;
    // Verify tender exists in catalog
    const tender = getTender(tenderId);
    if (!tender) {
      return res.status(422).json({ error: `Tender "${tenderId}" does not exist in catalog`, code: 'UNKNOWN_TENDER' });
    }

    const repo = getRepo();
    const note = await repo.createNote({
      userId: req.user.userId,
      tenderId,
      text,
    });
    res.status(201).json(note);
  } catch (err) {
    if (err.code === 'LIMIT_REACHED') {
      return res.status(422).json({ error: err.message, code: 'LIMIT_REACHED' });
    }
    next(err);
  }
});

notesRouter.put('/:id', validate(noteUpdateSchema), async (req, res, next) => {
  try {
    const repo = getRepo();
    const updated = await repo.updateNote(req.params.id, req.user.userId, req.body.text);
    if (!updated) {
      return res.status(404).json({ error: 'Note not found' });
    }
    res.json(updated);
  } catch (err) {
    if (err.status === 403) {
      return res.status(403).json({ error: err.message });
    }
    next(err);
  }
});

notesRouter.delete('/:id', async (req, res, next) => {
  try {
    const repo = getRepo();
    const ok = await repo.deleteNote(req.params.id, req.user.userId);
    if (!ok) {
      return res.status(404).json({ error: 'Note not found' });
    }
    res.status(204).end();
  } catch (err) {
    if (err.status === 403) {
      return res.status(403).json({ error: err.message });
    }
    next(err);
  }
});
