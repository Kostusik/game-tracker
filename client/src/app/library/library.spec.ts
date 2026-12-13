import { Game } from '../core/models';
import { formatRelease } from './format-release';
import { selectGames } from './library-store';

const game = (id: number, name: string, status: Game['status'], addedAt: string): Game => ({
  id,
  name,
  status,
  addedAt,
  appid: id,
  coverUrl: '',
  rating: null,
  note: null,
});
const games = [
  game(1, 'Portal 2', 'completed', '2026-01-02T00:00:00.000Z'),
  game(2, 'portal', 'planned', '2026-01-03T00:00:00.000Z'),
  game(3, 'Hades', 'completed', '2026-01-01T00:00:00.000Z'),
  game(4, 'Portal 10', 'playing', '2026-01-03T00:00:00.000Z'),
];
const ids = (list: Game[]) => list.map((g) => g.id);

describe('selectGames', () => {
  it('sorts by date, using the id to break ties', () => {
    expect(ids(selectGames(games, null, 'newest'))).toEqual([4, 2, 1, 3]);
    expect(ids(selectGames(games, null, 'oldest'))).toEqual([3, 1, 2, 4]);
  });

  it('sorts by name ignoring case, with numbers in order', () => {
    expect(ids(selectGames(games, null, 'name'))).toEqual([3, 2, 1, 4]);
    expect(ids(selectGames(games, null, 'name-desc'))).toEqual([4, 1, 2, 3]);
  });

  it('filters by status without changing the source', () => {
    expect(ids(selectGames(games, 'completed', 'name'))).toEqual([3, 1]);
    expect(ids(games)).toEqual([1, 2, 3, 4]);
  });
});

describe('formatRelease', () => {
  it('translates full dates and keeps free text', () => {
    expect(formatRelease({ releaseDate: 'May 18, 2015', comingSoon: false })).toContain(
      'травня 2015',
    );
    expect(formatRelease({ releaseDate: 'Q1 2027', comingSoon: true })).toBe(
      'Ще не вийшла (Q1 2027)',
    );
    expect(formatRelease({ releaseDate: null, comingSoon: true })).toBe('');
  });
});
