import { createApp } from './app.js';
import { config } from './config.js';
import { pool } from './db/pool.js';
import { seedDemo } from './db/seed.js';

if (config.SEED_DEMO) await seedDemo();

const server = createApp().listen(config.PORT, (error) => {
  if (error) throw error;
  console.log(`API listening on http://localhost:${config.PORT}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close(() => void pool.end());
    server.closeIdleConnections();
  });
}
