import { Router } from 'express';
import { z } from 'zod';
import { idSchema } from '../games/schema.js';
import { requireAuth } from '../middleware/auth.js';
import { steamLimiter } from '../middleware/rate-limit.js';
import { getSteamApp, searchSteam } from './client.js';

const searchQuery = z.object({ q: z.string().trim().min(2).max(100) });

export const steamRouter = Router();

// Signed-in users only, so this is not an open proxy.
steamRouter.use(requireAuth, steamLimiter);

steamRouter.get('/search', async (req, res) => {
  const { q } = searchQuery.parse(req.query);
  res.json({ results: await searchSteam(q) });
});

steamRouter.get('/apps/:appid', async (req, res) => {
  res.json({ app: await getSteamApp(idSchema.parse(req.params.appid)) });
});
