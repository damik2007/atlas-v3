// Rate limiting middleware using express-rate-limit
import rateLimit from 'express-rate-limit';
import { isTest } from '../config.js';

// Skip rate limiting entirely in test suites
const skip = () => isTest;

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: { error: 'Too many authentication attempts. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip,
});

export const feedbackLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: { error: 'Rate limit exceeded: maximum 5 feedback submissions per hour.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip,
});

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: { error: 'Too many requests. Please slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
  skip,
});
