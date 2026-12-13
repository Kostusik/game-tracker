# Game Tracker

A personal list of games: finished, in progress and planned. Search the Steam store, add a game with one click, then rate it and leave yourself a note. Game names and covers come from Steam. The interface is in Ukrainian.

**Live demo:** https://game-tracker-lime.vercel.app

| | |
| --- | --- |
| Demo email | `demo@example.com` |
| Demo password | `demo1234` |

The demo account is public and returns to its original list every time the server restarts.

## Screenshots

<!-- Placeholders: replace the files in docs/screenshots and update the paths. -->

| Library | Search |
| --- | --- |
| ![Library](docs/screenshots/library.svg) | ![Search](docs/screenshots/search.svg) |

| Sign in | Mobile |
| --- | --- |
| ![Sign in](docs/screenshots/sign-in.svg) | ![Mobile](docs/screenshots/mobile.svg) |

## Features

- Live Steam search with covers and full keyboard support
- Three statuses: completed, playing and planned, changed right on the card
- Counters that double as status filters; sorting by date added or name; both kept in the URL
- Optional rating from 1 to 10 and a short note
- A game cannot be added twice: suggestions mark it, and the database enforces it
- Every card opens the game's Steam page in a new tab
- Accounts with separate lists, plus a pre-filled demo account
- Skeleton loading, empty states, lazy-loaded covers, and clear messages with a retry when Steam is down
- Responsive from one column on phones to five on wide screens; respects reduced-motion settings

## Stack

| Part | Tools |
| --- | --- |
| Client | Angular 21 (standalone components, signals), Tailwind CSS 4 |
| Server | Node.js, Express 5, TypeScript, Zod |
| Database | MySQL 8, plain SQL migrations |
| Auth | JWT, bcrypt |
| Tests | Vitest; API tests run against a real MySQL with Steam mocked |

```
client/   Angular app
server/   Express API, migrations/, test/
```

## Run locally

Requires Node.js 22.12+ (or 24). MySQL does not have to be installed.

```bash
npm install
npm run setup                              # installs server and client packages
cp server/.env.example server/.env         # then set JWT_SECRET in it
```

Then, in two terminals:

```bash
npm run db     # local MySQL on port 3307, with migrations applied
```

```bash
npm run dev    # API on :3000, app on http://localhost:4200
```

`npm run db` downloads the official MySQL 8.4 binary on its first run (about 250 MB). It is a throwaway database: **its data is lost when you stop it.** To keep data, create a database on your own MySQL, set the `DB_*` values in `server/.env` and run `npm run db:migrate --prefix server` instead.

| Command | What it does |
| --- | --- |
| `npm test` | Server and client tests |
| `npm run build` | Production builds of both |
| `npm run db:migrate --prefix server` | Applies new files from `server/migrations` |
| `npm run db:seed --prefix server` | Restores the demo account |

## How the Steam integration works

Browsers cannot call the Steam store directly (no CORS headers), so the API proxies two endpoints, for signed-in users only:

| Steam endpoint | Used for |
| --- | --- |
| `store.steampowered.com/api/storesearch/` | Suggestions: id, name, small capsule image |
| `store.steampowered.com/api/appdetails` | Cover (`header_image`), genres, release date, description |

Both are unofficial and need no key, so they can change without notice. Because of that:

- Responses are validated. An unexpected shape is reported as "Steam unavailable" instead of breaking the app.
- Responses are cached in memory for 24 hours (`STEAM_CACHE_HOURS`). If Steam fails after that, the old copy is served.
- Cover URLs are always taken from `appdetails`. Newer ones contain a hash, so they cannot be built from the app id.
- The client waits 350 ms after the last keystroke before searching.

## API

All routes except register, login and health need an `Authorization: Bearer <token>` header. Errors look like `{ "error": { "code", "message" } }`.

| Route | |
| --- | --- |
| `POST /api/auth/register`, `POST /api/auth/login` | `{ email, password }` → `{ token, user }` |
| `GET /api/auth/me` | Current user |
| `GET /api/steam/search?q=` | Suggestions |
| `GET /api/steam/apps/:appid` | Game details |
| `GET /api/games` | Your list |
| `POST /api/games` | `{ appid, status, rating?, note? }` |
| `PATCH /api/games/:id` | Any of `{ status, rating, note }` |
| `DELETE /api/games/:id` | |
| `GET /api/health` | Checks the database connection |

## Deploy

Free plans change; check each provider's current limits.

### 1. Database: Aiven

1. Create a MySQL service on the free plan.
2. Copy the host, port, user, password, database name and **CA certificate** from its overview page.

### 2. API: Render

Create a Web Service from this repository:

| Setting | Value |
| --- | --- |
| Root directory | `server` |
| Build command | `npm ci --include=dev && npm run build` |
| Start command | `npm run start:prod` (applies migrations, then starts) |
| Health check path | `/api/health` |

Environment variables:

| Name | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | From Aiven |
| `DB_SSL` | `true` |
| `DB_CA_CERT` | The whole CA certificate |
| `JWT_SECRET` | A new random string, 32+ characters |
| `TRUST_PROXY` | `1` |
| `SEED_DEMO` | `true` |

Render sets `PORT` itself. Free services sleep when idle, so the first request can take up to a minute; the app tells the user when that happens.

### 3. Client: Vercel

1. In `client/vercel.json`, replace `game-tracker-e68s.onrender.com` with your own Render host and commit.
2. Import the repository and set the root directory to `client`. The rest comes from `vercel.json`.

Vercel forwards `/api/*` to Render, so the browser sees one origin and no CORS setup is needed.

## Notes

Not affiliated with Valve. Steam and game artwork belong to their owners.
