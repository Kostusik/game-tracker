export const STATUSES = ['completed', 'playing', 'planned'] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
  completed: 'Пройдено',
  playing: 'Проходжу зараз',
  planned: 'Планую',
};

export interface Game {
  id: number;
  appid: number;
  name: string;
  coverUrl: string;
  status: Status;
  rating: number | null;
  note: string | null;
  addedAt: string;
}

/** The part of a game its owner can edit. */
export type GameDetails = Pick<Game, 'status' | 'rating' | 'note'>;

export interface SearchResult {
  appid: number;
  name: string;
  thumbnailUrl: string;
}

export interface SteamApp {
  appid: number;
  name: string;
  coverUrl: string;
  genres: string[];
  releaseDate: string | null;
  comingSoon: boolean;
  description: string;
}

export const steamUrl = (appid: number): string => `https://store.steampowered.com/app/${appid}`;
