// Authentication middleware verifying Bearer JWT tokens
import { verifyToken } from '../services/jwt.js';

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: missing or invalid bearer token' });
  }

  const token = authHeader.slice(7).trim();
  try {
    const decoded = verifyToken(token);
    req.user = {
      userId: String(decoded.sub),
      email: decoded.email,
    };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Unauthorized: token expired or invalid' });
  }
}

export function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice(7).trim();
  try {
    const decoded = verifyToken(token);
    req.user = {
      userId: String(decoded.sub),
      email: decoded.email,
    };
  } catch {}
  next();
}
