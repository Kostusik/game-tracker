import { HttpClient } from '@angular/common/http';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { errorMessage } from '../core/error-message';
import {
  Game,
  GameDetails,
  STATUSES,
  STATUS_LABELS,
  SearchResult,
  Status,
  SteamApp,
} from '../core/models';
import { Toasts } from '../core/toasts';
import { Cover } from '../shared/cover';
import { Icon } from '../shared/icon';
import { formatRelease } from './format-release';
import { LibraryStore } from './library-store';
import { Modal } from './modal';

export type DialogTarget = { kind: 'add'; result: SearchResult } | { kind: 'edit'; game: Game };

/** Adds a Steam game to the list, or edits one that is already there. */
@Component({
  selector: 'app-game-dialog',
  imports: [Cover, Icon, Modal],
  templateUrl: './game-dialog.html',
})
export class GameDialog implements OnInit {
  readonly target = input.required<DialogTarget>();
  readonly closed = output<void>();

  private readonly http = inject(HttpClient);
  private readonly store = inject(LibraryStore);
  private readonly toasts = inject(Toasts);

  protected readonly statuses = STATUSES;
  protected readonly labels = STATUS_LABELS;
  protected readonly ratings = Array.from({ length: 10 }, (_, i) => i + 1);
  protected readonly noteLimit = 500;

  protected readonly status = signal<Status>('planned');
  protected readonly rating = signal<number | null>(null);
  protected readonly note = signal('');

  protected readonly app = signal<SteamApp | null>(null);
  protected readonly appError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);

  protected readonly isAdd = computed(() => this.target().kind === 'add');
  protected readonly name = computed(() => {
    const target = this.target();
    return target.kind === 'add' ? target.result.name : target.game.name;
  });
  protected readonly coverUrl = computed(() => {
    const target = this.target();
    return target.kind === 'edit' ? target.game.coverUrl : (this.app()?.coverUrl ?? null);
  });
  protected readonly facts = computed(() => {
    const app = this.app();
    return app ? [formatRelease(app), app.genres.join(', ')].filter(Boolean).join(' · ') : '';
  });

  ngOnInit(): void {
    const target = this.target();
    if (target.kind === 'edit') {
      this.status.set(target.game.status);
      this.rating.set(target.game.rating);
      this.note.set(target.game.note ?? '');
    } else {
      this.loadApp();
    }
  }

  protected loadApp(): void {
    const target = this.target();
    if (target.kind !== 'add') return;
    this.appError.set(null);
    this.http.get<{ app: SteamApp }>(`/api/steam/apps/${target.result.appid}`).subscribe({
      next: ({ app }) => this.app.set(app),
      error: (error: unknown) => this.appError.set(errorMessage(error)),
    });
  }

  protected save(): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.saveError.set(null);

    const target = this.target();
    const details: GameDetails = {
      status: this.status(),
      rating: this.rating(),
      note: this.note().trim() || null,
    };
    const request: Observable<Game> =
      target.kind === 'add'
        ? this.store.add(target.result.appid, details)
        : this.store.update(target.game, details);

    request.subscribe({
      next: (game) => {
        this.toasts.success(
          target.kind === 'add' ? `Додано: ${game.name}` : `Збережено: ${game.name}`,
        );
        this.closed.emit();
      },
      error: (error: unknown) => {
        this.saveError.set(errorMessage(error));
        this.saving.set(false);
      },
    });
  }
}
