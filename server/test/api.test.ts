import request from 'supertest';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { DEMO_EMAIL, DEMO_PASSWORD, demoGames } from '../src/db/demo-data.js';
import { pool } from '../src/db/pool.js';
import { seedDemo } from '../src/db/seed.js';

const app = createApp();

/** Steam is mocked so the suite is fast and works offline. supertest does not use fetch. */
const steam = vi.fn<(url: URL) => unknown>();
beforeEach(() => {
  vi.stubGlobal('fetch', async (url: string) => {
    const body = steam(new URL(url));
    return body instanceof Response ? body : Response.json(body);
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  steam.mockReset();
  vi.unstubAllGlobals();
});
afterAll(() => pool.end());

const details = (appid: number, data: object = {}) => ({
  [appid]: {
    success: true,
    data: {
      type: 'game',
      name: `Game ${appid}`,
      steam_appid: appid,
      header_image: `https://cdn.example.com/${appid}/header.jpg`,
      short_description: 'Fast &amp; &quot;fun&quot;',
      genres: [{ id: '1', description: 'Action' }],
      release_date: { coming_soon: false, date: 'May 18, 2015' },
      ...data,
    },
  },
});

let nextUser = 0;
async function signUp(): Promise<{ Authorization: string }> {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email: `user${nextUser++}@example.com`, password: 'password123' })
    .expect(201);
  return { Authorization: `Bearer ${res.body.token}` };
}

describe('auth', () => {
  it('registers, rejects a duplicate email and logs in', async () => {
    const credentials = { email: 'Ann@Example.com', password: 'correct horse' };
    await request(app).post('/api/auth/register').send(credentials).expect(201);

    const duplicate = await request(app).post('/api/auth/register').send(credentials).expect(409);
    expect(duplicate.body.error.code).toBe('EMAIL_TAKEN');

    const login = await request(app).post('/api/auth/login').send(credentials).expect(200);
    expect(login.body.user.email).toBe('ann@example.com');
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
    expect(me.body.user.email).toBe('ann@example.com');
  });

  it('rejects wrong credentials, weak passwords and bad tokens', async () => {
    const wrong = await request(app).post('/api/auth/login').send({ email: 'no@example.com', password: 'x' });
    expect([wrong.status, wrong.body.error.code]).toEqual([401, 'INVALID_CREDENTIALS']);
    await request(app).post('/api/auth/register').send({ email: 'a@example.com', password: 'short' }).expect(400);
    await request(app).get('/api/games').expect(401);
    await request(app).get('/api/games').set('Authorization', 'Bearer nope').expect(401);
  });
});

describe('login rate limit', () => {
  const attempts = async (email: string) => {
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) {
      statuses.push((await request(app).post('/api/auth/login').send({ email, password: 'wrong' })).status);
    }
    return statuses;
  };

  it('blocks repeated failures, but never the public demo account', async () => {
    expect((await attempts('victim@example.com')).at(-1)).toBe(429);
    expect((await attempts(DEMO_EMAIL)).at(-1)).toBe(401);
  });
});

describe('steam proxy', () => {
  it('maps search results, skips bundles and caches by normalized term', async () => {
    const auth = await signUp();
    steam.mockReturnValue({
      total: 2,
      items: [
        { type: 'app', id: 620, name: 'Portal 2', tiny_image: 'https://cdn.example.com/t.jpg' },
        { type: 'bundle', id: 1, name: 'Portal Bundle', tiny_image: 'https://cdn.example.com/b.jpg' },
      ],
    });
    const res = await request(app).get('/api/steam/search').query({ q: 'Portal  2' }).set(auth).expect(200);
    expect(res.body.results).toEqual([{ appid: 620, name: 'Portal 2', thumbnailUrl: 'https://cdn.example.com/t.jpg' }]);
    await request(app).get('/api/steam/search').query({ q: ' portal 2 ' }).set(auth).expect(200);
    expect(steam).toHaveBeenCalledTimes(1);
  });

  it('returns app details with decoded text', async () => {
    const auth = await signUp();
    steam.mockReturnValue(details(100));
    const res = await request(app).get('/api/steam/apps/100').set(auth).expect(200);
    expect(res.body.app).toMatchObject({ genres: ['Action'], releaseDate: 'May 18, 2015', description: 'Fast & "fun"' });
  });

  it.each([
    ['HTTP error', () => new Response('', { status: 503 })],
    ['rate limit body', () => null],
    ['HTML instead of JSON', () => new Response('<html>')],
    ['changed format', () => ({ results: [] })],
  ])('reports Steam as unavailable on %s', async (name, reply) => {
    const auth = await signUp();
    steam.mockImplementation(reply);
    const res = await request(app).get('/api/steam/search').query({ q: name }).set(auth).expect(502);
    expect(res.body.error.code).toBe('STEAM_UNAVAILABLE');
  });

  it('reports an unknown app as not found', async () => {
    const auth = await signUp();
    steam.mockReturnValue({ 101: { success: false } });
    const res = await request(app).get('/api/steam/apps/101').set(auth).expect(404);
    expect(res.body.error.code).toBe('STEAM_APP_NOT_FOUND');
  });
});

describe('games', () => {
  it('adds, rejects a duplicate, updates and deletes', async () => {
    const auth = await signUp();
    steam.mockReturnValue(details(200));

    const added = await request(app).post('/api/games').set(auth).send({ appid: 200, status: 'planned' }).expect(201);
    expect(added.body.game).toMatchObject({
      appid: 200,
      name: 'Game 200',
      coverUrl: 'https://cdn.example.com/200/header.jpg',
      status: 'planned',
      rating: null,
      note: null,
    });
    expect(Math.abs(Date.now() - Date.parse(added.body.game.addedAt))).toBeLessThan(60_000);

    const duplicate = await request(app).post('/api/games').set(auth).send({ appid: 200, status: 'playing' }).expect(409);
    expect(duplicate.body.error.code).toBe('ALREADY_ADDED');

    const url = `/api/games/${added.body.game.id}`;
    const updated = await request(app).patch(url).set(auth).send({ status: 'completed', rating: 9, note: ' Чудово ' });
    expect(updated.body.game).toMatchObject({ status: 'completed', rating: 9, note: 'Чудово' });
    const cleared = await request(app).patch(url).set(auth).send({ rating: null, note: '' });
    expect(cleared.body.game).toMatchObject({ status: 'completed', rating: null, note: null });

    await request(app).patch(url).set(auth).send({ rating: 11 }).expect(400);
    await request(app).patch(url).set(auth).send({}).expect(400);

    await request(app).delete(url).set(auth).expect(204);
    await request(app).delete(url).set(auth).expect(404);
    expect((await request(app).get('/api/games').set(auth)).body.games).toEqual([]);
  });

  it('accepts only one of two simultaneous adds', async () => {
    const auth = await signUp();
    steam.mockReturnValue(details(201));
    const add = () => request(app).post('/api/games').set(auth).send({ appid: 201, status: 'planned' });
    const statuses = (await Promise.all([add(), add()])).map((r) => r.status).sort();
    expect(statuses).toEqual([201, 409]);
  });

  it("does not expose or change another user's games", async () => {
    const [owner, other] = [await signUp(), await signUp()];
    steam.mockReturnValue(details(202));
    const { body } = await request(app).post('/api/games').set(owner).send({ appid: 202, status: 'playing' });
    const url = `/api/games/${body.game.id}`;
    await request(app).patch(url).set(other).send({ status: 'planned' }).expect(404);
    await request(app).delete(url).set(other).expect(404);
    expect((await request(app).get('/api/games').set(other)).body.games).toEqual([]);
    expect((await request(app).get('/api/games').set(owner)).body.games[0].status).toBe('playing');
    // The same game is fine on two different lists.
    await request(app).post('/api/games').set(other).send({ appid: 202, status: 'planned' }).expect(201);
  });

  it('rejects things that are not games', async () => {
    const auth = await signUp();
    steam.mockReturnValue(details(203, { type: 'music' }));
    const res = await request(app).post('/api/games').set(auth).send({ appid: 203, status: 'planned' }).expect(422);
    expect(res.body.error.code).toBe('NOT_A_GAME');
  });
});

it('restores the demo account on every seed', async () => {
  await seedDemo();
  const login = () => request(app).post('/api/auth/login').send({ email: DEMO_EMAIL, password: DEMO_PASSWORD }).expect(200);
  const auth = { Authorization: `Bearer ${(await login()).body.token}` };
  const { games } = (await request(app).get('/api/games').set(auth)).body;
  expect(games.map((g: { appid: number }) => g.appid)).toEqual(demoGames.map((g) => g.appid));

  await request(app).delete(`/api/games/${games[0].id}`).set(auth).expect(204);
  await seedDemo();
  await login();
  expect((await request(app).get('/api/games').set(auth)).body.games).toHaveLength(demoGames.length);
});
