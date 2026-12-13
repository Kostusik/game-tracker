import { Component, DestroyRef, inject, signal } from '@angular/core';

/** Render while waiting: after a few seconds it explains why (free hosting sleeps when idle). */
@Component({
  selector: 'app-slow-hint',
  template: `
    @if (visible()) {
      <p class="text-sm text-muted">
        Сервер прокидається після простою. Це може тривати до хвилини.
      </p>
    }
  `,
  host: { role: 'status' },
})
export class SlowHint {
  protected readonly visible = signal(false);

  constructor() {
    const timer = setTimeout(() => this.visible.set(true), 4000);
    inject(DestroyRef).onDestroy(() => clearTimeout(timer));
  }
}
