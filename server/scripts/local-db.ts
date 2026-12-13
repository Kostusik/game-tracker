/**
 * Starts a throwaway MySQL 8.4 for development, so nothing has to be installed.
 * The official binary is downloaded once (~250 MB). Data is gone when it stops.
 */
import { createDB } from 'mysql-memory-server';

const PORT = 3307;

console.log('Starting local MySQL (the first run downloads it, which can take a few minutes)...');
await createDB({ version: '8.4.x', port: PORT, dbName: 'game_tracker', xEnabled: 'OFF', logLevel: 'WARN' });

// Migrate here, so the API has usable tables as soon as it connects.
Object.assign(process.env, {
  DB_HOST: '127.0.0.1',
  DB_PORT: String(PORT),
  DB_USER: 'root',
  DB_PASSWORD: '',
  DB_NAME: 'game_tracker',
  DB_SSL: 'false',
});
const { migrate } = await import('../src/db/migrate.js');
await migrate();
console.log(`MySQL is ready on 127.0.0.1:${PORT} (user root, no password, database game_tracker).`);

setInterval(() => {}, 1 << 30); // keep running until Ctrl+C
