// Health and version inspection endpoints
import { Router } from 'express';
import { getDbStatus } from '../db.js';

export const healthRouter = Router();

healthRouter.get('/health', (req, res) => {
  const dbStatus = getDbStatus();
  const isHealthy = dbStatus === 'connected' || dbStatus === 'memory';
  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    db: dbStatus,
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

healthRouter.get('/version', (req, res) => {
  res.json({
    version: '1.2.0',
    service: 'atlas-api',
    commit: process.env.GIT_COMMIT || 'feature/fullstack',
    buildTime: process.env.BUILD_TIME || '2026-11-14T23:00:00Z',
    nodeVersion: process.version,
    environment: process.env.NODE_ENV || 'development',
  });
});
