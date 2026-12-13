import type { RequestHandler, Response } from 'express';
import { verifyToken } from '../auth/token.js';
import { ApiError } from '../errors.js';

export const requireAuth: RequestHandler = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  const userId = scheme === 'Bearer' && token ? verifyToken(token) : null;
  if (userId === null) throw new ApiError(401, 'UNAUTHORIZED', 'Sign in to continue.');
  res.locals['userId'] = userId;
  next();
};

/** Only call behind `requireAuth`. */
export function userIdOf(res: Response): number {
  return res.locals['userId'] as number;
}
