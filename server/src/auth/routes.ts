import bcrypt from 'bcryptjs';
import { Router } from 'express';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import { isDuplicateKey, pool } from '../db/pool.js';
import { ApiError } from '../errors.js';
import { requireAuth, userIdOf } from '../middleware/auth.js';
import { loginLimiter, registerLimiter } from '../middleware/rate-limit.js';
import { BCRYPT_ROUNDS } from './password.js';
import { signToken } from './token.js';

const email = z.string().trim().toLowerCase().max(190).pipe(z.email());
const loginSchema = z.object({ email, password: z.string().min(1).max(200) });
const registerSchema = z.object({
  email,
  // bcrypt ignores everything past 72 bytes, so reject it instead of truncating.
  password: z
    .string()
    .min(8, 'at least 8 characters')
    .refine((p) => Buffer.byteLength(p) <= 72, 'at most 72 bytes'),
});

// Compared against when the email is unknown, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync('no such user', BCRYPT_ROUNDS);

export const authRouter = Router();

authRouter.post('/register', registerLimiter, async (req, res) => {
  const body = registerSchema.parse(req.body);
  const hash = await bcrypt.hash(body.password, BCRYPT_ROUNDS);
  try {
    const [{ insertId: id }] = await pool.execute<ResultSetHeader>(
      'INSERT INTO users (email, password_hash) VALUES (?, ?)',
      [body.email, hash],
    );
    res.status(201).json({ token: signToken(id), user: { id, email: body.email } });
  } catch (error) {
    if (isDuplicateKey(error)) throw new ApiError(409, 'EMAIL_TAKEN', 'This email is already registered.');
    throw error;
  }
});

authRouter.post('/login', loginLimiter, async (req, res) => {
  const body = loginSchema.parse(req.body);
  const [rows] = await pool.execute<RowDataPacket[]>(
    'SELECT id, email, password_hash FROM users WHERE email = ?',
    [body.email],
  );
  const user = rows[0];
  const valid = await bcrypt.compare(body.password, user?.['password_hash'] ?? DUMMY_HASH);
  if (!user || !valid) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Wrong email or password.');
  res.json({ token: signToken(user['id']), user: { id: user['id'], email: user['email'] } });
});

authRouter.get('/me', requireAuth, async (_req, res) => {
  const [rows] = await pool.execute<RowDataPacket[]>('SELECT id, email FROM users WHERE id = ?', [userIdOf(res)]);
  if (!rows[0]) throw new ApiError(401, 'UNAUTHORIZED', 'This account no longer exists.');
  res.json({ user: rows[0] });
});
