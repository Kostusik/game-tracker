import { Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../core/auth';
import { errorMessage } from '../core/error-message';
import { Game, STATUSES, STATUS_LABELS, Status } from '../core/models';
import { Toasts } from '../core/toasts';
import { Icon } from '../shared/icon';
import { Logo } from '../shared/logo';
import { SlowHint } from '../shared/slow-hint';
import { GameCard } from './game-card';
import { DialogTarget, GameDialog } from './game-dialog';
import { GameSearch } from './game-search';
import { LibraryStore, SORTS, Sort, selectGames } from './library-store';
import { Modal } from './modal';

const EMPTY_FILTER: Record<Status, string> = {
  completed: 'Ще жодної пройденої гри. Змініть статус на картці, коли щось завершите.',
  playing: 'Зараз ви нічого не проходите. Оберіть щось із запланованого.',
  planned: 'У планах порожньо. Знайдіть гру в пошуку вгорі й додайте її сюди.',
};

@Component({
  selector: 'app-library-page',
  imports: [RouterLink, GameCard, GameDialog, GameSearch, Icon, Logo, Modal, SlowHint],
  templateUrl: './library-page.html',
  providers: [LibraryStore],
})
export class LibraryPage {
  // Bound from the query string, so a filtered view survives a reload.
  readonly status = input<string>();
  readonly sort = input<string>();

  protected readonly store = inject(LibraryStore);
  protected readonly auth = inject(Auth);
  private readonly toasts = inject(Toasts);
  private readonly router = inject(Router);

  protected readonly skeletons = Array.from({ length: 10 }, (_, i) => i);
  protected readonly sortOptions = Object.entries(SORTS) as [Sort, string][];

  protected readonly activeStatus = computed(
    () => STATUSES.find((s) => s === this.status()) ?? null,
  );
  protected readonly activeSort = computed<Sort>(() => {
    const sort = this.sort();
    return sort && Object.keys(SORTS).includes(sort) ? (sort as Sort) : 'newest';
  });

  protected readonly tabs = computed(() => [
    { status: null, label: 'Усі', count: this.store.games().length },
    ...STATUSES.map((status) => ({
      status,
      // "Проходжу зараз" does not fit four tabs on a phone.
      label: status === 'playing' ? 'Проходжу' : STATUS_LABELS[status],
      count: this.store.counts()[status],
    })),
  ]);
  protected readonly visibleGames = computed(() =>
    selectGames(this.store.games(), this.activeStatus(), this.activeSort()),
  );
  protected readonly emptyFilterText = computed(() => {
    const status = this.activeStatus();
    return status ? EMPTY_FILTER[status] : '';
  });

  protected readonly dialog = signal<DialogTarget | null>(null);
  protected readonly deleting = signal<Game | null>(null);
  protected readonly deletePending = signal(false);

  constructor() {
    this.store.load();
  }

  protected changeSort(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as Sort;
    void this.router.navigate([], {
      queryParams: { sort: value === 'newest' ? null : value },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected changeStatus(game: Game, status: Status): void {
    this.store.update(game, { status }).subscribe({
      next: () => this.toasts.success(`${game.name}: ${STATUS_LABELS[status].toLowerCase()}`),
      error: (error: unknown) => this.toasts.error(errorMessage(error)),
    });
  }

  protected confirmDelete(game: Game): void {
    if (this.deletePending()) return;
    this.deletePending.set(true);
    const finish = () => {
      this.deletePending.set(false);
      this.deleting.set(null);
    };
    this.store.remove(game).subscribe({
      next: () => {
        finish();
        this.toasts.success(`Видалено: ${game.name}`);
      },
      error: (error: unknown) => {
        finish();
        this.toasts.error(errorMessage(error));
      },
    });
  }
}
