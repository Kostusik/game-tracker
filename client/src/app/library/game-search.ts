import { HttpClient } from '@angular/common/http';
import {
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, catchError, concat, map, of, switchMap, timer } from 'rxjs';
import { errorMessage } from '../core/error-message';
import { SearchResult } from '../core/models';
import { Icon } from '../shared/icon';

type SearchState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'results'; items: SearchResult[] }
  | { kind: 'error'; message: string };

const DEBOUNCE_MS = 350;
const MIN_LENGTH = 2;

/** Steam search box with live suggestions (ARIA combobox pattern). */
@Component({
  selector: 'app-game-search',
  imports: [Icon],
  templateUrl: './game-search.html',
  host: { class: 'relative block', '(focusout)': 'onFocusOut($event)' },
})
export class GameSearch {
  readonly addedAppids = input.required<Set<number>>();
  readonly picked = output<SearchResult>();

  private readonly http = inject(HttpClient);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  private readonly requests = new Subject<{ term: string; delay: number }>();

  protected readonly term = signal('');
  protected readonly state = signal<SearchState>({ kind: 'idle' });
  protected readonly open = signal(false);
  protected readonly activeIndex = signal(-1);

  protected readonly items = computed(() => {
    const state = this.state();
    return state.kind === 'results' ? state.items : [];
  });
  protected readonly errorText = computed(() => {
    const state = this.state();
    return state.kind === 'error' ? state.message : '';
  });
  protected readonly expanded = computed(() => this.open() && this.state().kind !== 'idle');
  protected readonly announcement = computed(() => {
    if (!this.open() || this.state().kind !== 'results') return '';
    return this.items().length ? `Знайдено: ${this.items().length}` : 'Нічого не знайдено';
  });

  constructor() {
    this.requests
      .pipe(
        // switchMap drops both the pending delay and the previous request.
        switchMap(({ term, delay }) =>
          term.length < MIN_LENGTH ? of<SearchState>({ kind: 'idle' }) : this.search(term, delay),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((state) => {
        this.state.set(state);
        this.activeIndex.set(-1);
      });
  }

  focus(): void {
    this.field().nativeElement.focus();
  }

  protected onInput(value: string): void {
    const changed = value.trim() !== this.term().trim();
    this.term.set(value);
    this.open.set(true);
    if (changed) this.requests.next({ term: value.trim(), delay: DEBOUNCE_MS });
  }

  protected retry(): void {
    this.focus();
    this.requests.next({ term: this.term().trim(), delay: 0 });
  }

  protected clear(): void {
    this.onInput('');
    this.focus();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const count = this.items().length;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        if (!this.open()) {
          this.open.set(true);
          return;
        }
        if (!count) return;
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const from = this.activeIndex() === -1 && step === -1 ? 0 : this.activeIndex();
        const next = (from + step + count) % count;
        this.activeIndex.set(next);
        this.host.nativeElement
          .querySelector(`#suggestion-${next}`)
          ?.scrollIntoView({ block: 'nearest' });
        return;
      }
      case 'Enter': {
        const item = this.items()[this.activeIndex()];
        if (this.expanded() && item) {
          event.preventDefault();
          this.pick(item);
        }
        return;
      }
      case 'Escape':
        if (this.expanded()) {
          event.preventDefault();
          this.open.set(false);
        }
    }
  }

  protected pick(item: SearchResult): void {
    if (this.addedAppids().has(item.appid)) return;
    this.open.set(false);
    this.picked.emit(item);
  }

  protected onFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) this.open.set(false);
  }

  private search(term: string, delay: number): Observable<SearchState> {
    const request = timer(delay).pipe(
      switchMap(() =>
        this.http.get<{ results: SearchResult[] }>('/api/steam/search', { params: { q: term } }),
      ),
      map(({ results }): SearchState => ({ kind: 'results', items: results })),
      catchError((error: unknown) =>
        of<SearchState>({ kind: 'error', message: errorMessage(error) }),
      ),
    );
    return concat(of<SearchState>({ kind: 'loading' }), request);
  }
}
