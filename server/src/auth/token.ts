import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export function signToken(userId: number): string {
  return jwt.sign({}, config.JWT_SECRET, {
    algorithm: 'HS256',
    subject: String(userId),
    expiresIn: Math.round(config.JWT_EXPIRES_DAYS * 24 * 60 * 60),
  });
}

/** Returns the user id, or null when the token is invalid or expired. */
export function verifyToken(token: string): number | null {
  try {
    const id = Number(jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] }).sub);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}
