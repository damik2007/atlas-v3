// Authentication routes: register, login, me, logout, change-password
import { Router } from 'express';
import { getRepo } from '../db.js';
import { hashPassword, verifyPassword, dummyVerify } from '../services/password.js';
import { signToken } from '../services/jwt.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { registerSchema, loginSchema } from '../middleware/schemas.js';
import { demoCompanies } from '../../src/data/index.js';

export const authRouter = Router();

authRouter.post('/register', authLimiter, validate(registerSchema), async (req, res, next) => {
  try {
    const { email, name, password } = req.body;
    const repo = getRepo();

    const existing = await repo.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'A user with this email address already exists' });
    }

    const passwordHash = await hashPassword(password);
    const user = await repo.createUser({ email, name, passwordHash });

    // Seed an initial company cloned from co-demo preset owned by this user
    try {
      const { id: dropId, ...baseDemo } = demoCompanies[0];
      await repo.createCompany(user.id, {
        ...baseDemo,
        name: `${name}'s Company`,
      });
    } catch {}

    const token = signToken(user);
    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role || 'Member',
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', authLimiter, validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const repo = getRepo();

    const user = await repo.findUserByEmail(email);
    if (!user) {
      await dummyVerify(password);
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    await repo.updateUserLastLogin(user.id);
    const token = signToken(user);

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role || 'Member',
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const repo = getRepo();
    const user = await repo.findUserById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role || 'Member',
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', (req, res) => {
  // Client discards JWT token from memory/localStorage
  res.status(204).end();
});

authRouter.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'Invalid password format. Must be at least 8 characters.' });
    }

    const repo = getRepo();
    const user = await repo.findUserById(req.user.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const valid = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    user.passwordHash = await hashPassword(newPassword);
    if (repo.users.set) {
      repo.users.set(String(user.id), user);
    } else if (repo.users.updateOne) {
      await repo.users.updateOne({ _id: user._id }, { $set: { passwordHash: user.passwordHash } });
    }

    res.json({ ok: true, message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
});
