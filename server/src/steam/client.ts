import { z } from 'zod';
import { config } from '../config.js';
import { ApiError } from '../errors.js';
import { TtlCache } from './cache.js';

const STORE = 'https://store.steampowered.com/api';

export interface SteamSearchResult {
  appid: number;
  name: string;
  /** 231x87 capsule. storesearch does not return header.jpg. */
  thumbnailUrl: string;
}

export interface SteamApp {
  appid: number;
  name: string;
  type: string;
  coverUrl: string;
  genres: string[];
  releaseDate: string | null;
  comingSoon: boolean;
  description: string;
}

// Only the fields we use. These endpoints are undocumented, so validate them.
const searchSchema = z.object({
  items: z.array(z.object({ type: z.string(), id: z.number().int(), name: z.string(), tiny_image: z.string() })),
});

const detailsSchema = z.record(
  z.string(),
  z.object({
    success: z.boolean(),
    data: z
      .object({
        type: z.string(),
        name: z.string(),
        steam_appid: z.number().int(),
        header_image: z.url(),
        short_description: z.string().default(''),
        genres: z.array(z.object({ description: z.string() })).default([]),
        release_date: z.object({ coming_soon: z.boolean(), date: z.string() }).optional(),
      })
      .optional(),
  }),
);

const unavailable = () => new ApiError(502, 'STEAM_UNAVAILABLE', 'Steam is not responding. Try again later.');
const isUnavailable = (error: unknown) => error instanceof ApiError && error.code === 'STEAM_UNAVAILABLE';

const ttl = config.STEAM_CACHE_HOURS * 60 * 60 * 1000;
const searchCache = new TtlCache<SteamSearchResult[]>(ttl, 1000, isUnavailable);
const appCache = new TtlCache<SteamApp>(ttl, 1000, isUnavailable);

/** Timeouts, network failures, rate limiting and unexpected shapes all become STEAM_UNAVAILABLE. */
async function request<T>(path: string, params: Record<string, string>, schema: z.ZodType<T>): Promise<T> {
  const url = `${STORE}/${path}?${new URLSearchParams({ ...params, l: 'english', cc: 'US' })}`;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(config.STEAM_TIMEOUT_MS) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return schema.parse(await response.json());
  } catch (error) {
    console.warn(`Steam request failed (${path}):`, error instanceof Error ? error.message : error);
    throw unavailable();
  }
}

export function searchSteam(term: string): Promise<SteamSearchResult[]> {
  const query = term.trim().replace(/\s+/g, ' ').toLowerCase();
  return searchCache.get(query, async () => {
    const { items } = await request('storesearch/', { term: query }, searchSchema);
    return items
      .filter((item) => item.type === 'app') // skip bundles and packages: they have no app page
      .map((item) => ({ appid: item.id, name: decodeEntities(item.name), thumbnailUrl: item.tiny_image }));
  });
}

export function getSteamApp(appid: number): Promise<SteamApp> {
  return appCache.get(String(appid), async () => {
    const body = await request('appdetails', { appids: String(appid) }, detailsSchema);
    const entry = body[String(appid)];
    if (!entry) throw unavailable();
    if (!entry.success || !entry.data) {
      throw new ApiError(404, 'STEAM_APP_NOT_FOUND', 'This game was not found on Steam.');
    }
    const { data } = entry;
    return {
      appid: data.steam_appid,
      name: decodeEntities(data.name),
      type: data.type,
      coverUrl: data.header_image,
      genres: data.genres.map((g) => g.description),
      releaseDate: data.release_date?.date || null,
      comingSoon: data.release_date?.coming_soon ?? false,
      description: decodeEntities(data.short_description),
    };
  });
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** Steam returns HTML-escaped text; the client renders it as plain text. */
export function decodeEntities(text: string): string {
  return text.replace(/&(?:#(\d{1,6})|(\w+));/g, (match, code?: string, name?: string) =>
    code ? String.fromCodePoint(Number(code)) : (ENTITIES[name!] ?? match),
  );
}
