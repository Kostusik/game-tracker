import type { Request, Response } from 'express';
import { ipKeyGenerator, rateLimit, type Options } from 'express-rate-limit';
import { DEMO_EMAIL } from '../db/demo-data.js';
import { ApiError } from '../errors.js';
import { userIdOf } from './auth.js';

const MINUTE = 60_000;

const limiter = (options: Partial<Options>) =>
  rateLimit({
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new ApiError(429, 'RATE_LIMITED', 'Too many requests. Try again later.')),
    ...options,
  });

const emailOf = (req: Request) => String(req.body?.email ?? '').trim().toLowerCase();

/**
 * Counts failed logins only, per address and email. Behind the Vercel proxy visitors
 * share addresses, so the demo account is exempt: its password is public anyway, and
 * otherwise anyone could lock everybody out of it.
 */
export const loginLimiter = limiter({
  windowMs: 15 * MINUTE,
  limit: 10,
  skipSuccessfulRequests: true,
  skip: (req) => emailOf(req) === DEMO_EMAIL,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? '')}|${emailOf(req)}`,
});

export const registerLimiter = limiter({ windowMs: 60 * MINUTE, limit: 20 });

/** Protects our Steam quota. Must run after `requireAuth`. */
export const steamLimiter = limiter({
  windowMs: MINUTE,
  limit: 60,
  keyGenerator: (_req, res) => `user:${userIdOf(res as Response)}`,
});
