import { SteamApp } from '../core/models';

const dateFormat = new Intl.DateTimeFormat('uk', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/** Steam sends "May 18, 2015", but also free text such as "Q1 2027" or "To be announced". */
export function formatRelease(app: Pick<SteamApp, 'releaseDate' | 'comingSoon'>): string {
  const raw = app.releaseDate;
  if (!raw) return '';
  const date = /^[A-Z][a-z]{2} \d{1,2}, \d{4}$/.test(raw) ? new Date(raw) : null;
  const text = date && !Number.isNaN(date.getTime()) ? dateFormat.format(date) : raw;
  return app.comingSoon ? `Ще не вийшла (${text})` : text;
}
