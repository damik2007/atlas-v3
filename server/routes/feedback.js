// Feedback survey endpoints (Phase 3b)
import crypto from 'node:crypto';
import { Router } from 'express';
import { getRepo } from '../db.js';
import { validate } from '../middleware/validate.js';
import { feedbackLimiter } from '../middleware/rateLimiter.js';
import { feedbackSchema } from '../middleware/schemas.js';
import { EXPORT_KEY } from '../config.js';

function timingSafeStringMatch(provided, expected) {
  if (!provided || !expected) return false;
  const providedDigest = crypto.createHash('sha256').update(String(provided)).digest();
  const expectedDigest = crypto.createHash('sha256').update(String(expected)).digest();
  return crypto.timingSafeEqual(providedDigest, expectedDigest);
}

export const feedbackRouter = Router();

feedbackRouter.post('/', feedbackLimiter, validate(feedbackSchema), async (req, res, next) => {
  try {
    const { clientId, q1, q2, q3, q4, q5, comment, role, website } = req.body;
    // Honeypot spam defense: if website field is filled, silently discard or reject
    if (website && website.trim() !== '') {
      return res.status(400).json({ error: 'Spam detected' });
    }

    const repo = getRepo();
    // Guard against test probes or automated tests polluting production MongoDB collection
    if (repo.constructor.name === 'MongoRepository' && (clientId.startsWith('test-') || clientId.startsWith('newman-') || req.headers['x-test-run'] === 'true')) {
      return res.status(201).json({
        ok: true,
        id: 'probe_test_id',
        message: 'Feedback received successfully. Thank you for rating ATLAS!',
      });
    }

    const result = await repo.submitFeedback({
      clientId,
      q1,
      q2,
      q3,
      q4,
      q5,
      comment,
      role,
    });

    res.status(201).json({
      ok: true,
      id: result.id,
      message: 'Feedback received successfully. Thank you for rating ATLAS!',
    });
  } catch (err) {
    if (err.code === 'ALREADY_SUBMITTED') {
      return res.status(409).json({ error: 'You have already submitted feedback from this device. Thank you!' });
    }
    next(err);
  }
});

feedbackRouter.get('/summary', async (req, res, next) => {
  try {
    const repo = getRepo();
    const summary = await repo.getFeedbackSummary();
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

feedbackRouter.get('/export', async (req, res, next) => {
  try {
    if (!EXPORT_KEY) {
      return res.status(503).json({ error: 'Feedback export is disabled: EXPORT_KEY is not configured' });
    }
    const key = req.headers['x-export-key'];
    if (!timingSafeStringMatch(key, EXPORT_KEY)) {
      return res.status(401).json({ error: 'Unauthorized: invalid or missing x-export-key header' });
    }

    const repo = getRepo();
    const exportData = await repo.getFeedbackExport();
    res.json(exportData);
  } catch (err) {
    next(err);
  }
});
