// Express application setup with middleware, security headers, CORS, and routing
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';

import { isTest, isOriginAllowed } from './config.js';
import { authRouter } from './routes/auth.js';
import { bootstrapRouter } from './routes/bootstrap.js';
import { companiesRouter } from './routes/companies.js';
import { notesRouter } from './routes/notes.js';
import { savedRouter } from './routes/saved.js';
import { catalogRouter } from './routes/catalog.js';
import { enginesRouter } from './routes/engines.js';
import { feedbackRouter } from './routes/feedback.js';
import { healthRouter } from './routes/health.js';

export const app = express();

app.set('trust proxy', 1);

// Security middleware
app.use(
  helmet({
    contentSecurityPolicy: false, // CSP handled on frontend
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Dynamic CORS origin handler
app.use(
  cors({
    origin: (origin, callback) => {
      if (isOriginAllowed(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS policy`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'If-None-Match', 'x-export-key'],
  })
);

app.use(compression());
app.use(express.json({ limit: '1mb' }));

if (!isTest) {
  app.use(morgan('combined'));
}

// API Routes
app.use('/api', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/bootstrap', bootstrapRouter);
app.use('/api/companies', companiesRouter);
app.use('/api/notes', notesRouter);
app.use('/api/saved', savedRouter);
app.use('/api/engines', enginesRouter);
app.use('/api/feedback', feedbackRouter);
app.use('/api', catalogRouter);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Centralized error handler
app.use((err, req, res, next) => {
  const status = err.status || 500;
  const isServerErr = status >= 500;

  if (isServerErr && !isTest) {
    console.error('[API Error]', err);
  }

  res.status(status).json({
    error: isServerErr ? 'Internal Server Error' : err.message || 'An error occurred',
    code: err.code || (isServerErr ? 'INTERNAL_ERROR' : undefined),
    ...(process.env.NODE_ENV === 'development' ? { stack: err.stack } : {}),
  });
});
