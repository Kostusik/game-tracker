import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Toasts } from './core/toasts';
import { Icon } from './shared/icon';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Icon],
  template: `
    <router-outlet />

    <div
      role="status"
      class="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2 sm:left-auto sm:items-end"
    >
      @for (toast of toasts.items(); track toast.id) {
        <div
          class="pointer-events-auto flex max-w-md items-center gap-3 rounded-md border border-line bg-raised py-1 pr-1 pl-4 text-sm shadow-lg shadow-black/50"
        >
          <app-icon
            [name]="toast.kind === 'success' ? 'completed' : 'alert'"
            [class]="toast.kind === 'success' ? 'text-accent' : 'text-danger'"
          />
          <p class="min-w-0 py-2 break-words">{{ toast.text }}</p>
          <button
            type="button"
            class="btn-icon"
            aria-label="Закрити сповіщення"
            (click)="toasts.dismiss(toast.id)"
          >
            <app-icon name="close" class="size-4" />
          </button>
        </div>
      }
    </div>
  `,
})
export class App {
  protected readonly toasts = inject(Toasts);
}
