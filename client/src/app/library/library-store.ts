import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { errorMessage } from '../core/error-message';
import { Game, GameDetails, Status } from '../core/models';

export const SORTS = {
  newest: 'Спочатку нові',
  oldest: 'Спочатку старі',
  name: 'Назва А–Я',
  'name-desc': 'Назва Я–А',
} as const;
export type Sort = keyof typeof SORTS;

const collator = new Intl.Collator('uk', { numeric: true, sensitivity: 'base' });
const comparators: Record<Sort, (a: Game, b: Game) => number> = {
  newest: (a, b) => b.addedAt.localeCompare(a.addedAt) || b.id - a.id,
  oldest: (a, b) => a.addedAt.localeCompare(b.addedAt) || a.id - b.id,
  name: (a, b) => collator.compare(a.name, b.name),
  'name-desc': (a, b) => collator.compare(b.name, a.name),
};

export function selectGames(games: Game[], status: Status | null, sort: Sort): Game[] {
  return games.filter((g) => !status || g.status === status).sort(comparators[sort]);
}

/** The signed-in user's list. Provided by LibraryPage, so it never outlives the session. */
@Injectable()
export class LibraryStore {
  private readonly http = inject(HttpClient);

  readonly games = signal<Game[]>([]);
  readonly state = signal<'loading' | 'ready' | 'failed'>('loading');
  readonly error = signal('');

  readonly counts = computed(() => {
    const counts: Record<Status, number> = { completed: 0, playing: 0, planned: 0 };
    for (const game of this.games()) counts[game.status]++;
    return counts;
  });
  readonly appids = computed(() => new Set(this.games().map((g) => g.appid)));

  load(): void {
    this.state.set('loading');
    this.http.get<{ games: Game[] }>('/api/games').subscribe({
      next: ({ games }) => {
        this.games.set(games);
        this.state.set('ready');
      },
      error: (error: unknown) => {
        this.error.set(errorMessage(error));
        this.state.set('failed');
      },
    });
  }

  add(appid: number, details: GameDetails): Observable<Game> {
    return this.http.post<{ game: Game }>('/api/games', { appid, ...details }).pipe(
      map(({ game }) => game),
      tap((game) => this.games.update((games) => [game, ...games])),
    );
  }

  /** Applies the change immediately and takes it back if the server refuses it. */
  update(game: Game, changes: Partial<GameDetails>): Observable<Game> {
    this.replace({ ...game, ...changes });
    return this.http.patch<{ game: Game }>(`/api/games/${game.id}`, changes).pipe(
      map(({ game: saved }) => saved),
      tap({ next: (saved) => this.replace(saved), error: () => this.replace(game) }),
    );
  }

  remove(game: Game): Observable<void> {
    return this.http
      .delete<void>(`/api/games/${game.id}`)
      .pipe(tap(() => this.games.update((games) => games.filter((g) => g.id !== game.id))));
  }

  private replace(game: Game): void {
    this.games.update((games) => games.map((g) => (g.id === game.id ? game : g)));
  }
}
