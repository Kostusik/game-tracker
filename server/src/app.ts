import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { authRouter } from './auth/routes.js';
import { config } from './config.js';
import { pool } from './db/pool.js';
import { ApiError } from './errors.js';
import { gamesRouter } from './games/routes.js';
import { errorHandler } from './middleware/error-handler.js';
import { steamRouter } from './steam/routes.js';

export function createApp(): Express {
  const app = express();
  app.set('trust proxy', config.TRUST_PROXY);
  app.use(helmet());
  app.use(cors({ origin: config.CORS_ORIGINS }));
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', async (_req, res) => {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRouter);
  app.use('/api/steam', steamRouter);
  app.use('/api/games', gamesRouter);

  app.use(() => {
    throw new ApiError(404, 'NOT_FOUND', 'No such endpoint.');
  });
  app.use(errorHandler);
  return app;
}
