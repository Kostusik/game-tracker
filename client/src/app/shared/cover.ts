import { Component, input, linkedSignal } from '@angular/core';

/** A 460x215 Steam header. Reserves its space and falls back to the game's name. */
@Component({
  selector: 'app-cover',
  template: `
    @if (state() === 'failed') {
      <span
        class="flex size-full items-center justify-center p-3 text-center font-display text-sm text-muted"
      >
        {{ name() }}
      </span>
    } @else {
      <img
        [src]="src()"
        alt=""
        width="460"
        height="215"
        loading="lazy"
        decoding="async"
        class="size-full object-cover transition-opacity duration-300"
        [class.opacity-0]="state() === 'loading'"
        (load)="state.set('loaded')"
        (error)="state.set('failed')"
      />
    }
  `,
  host: {
    class: 'block aspect-[460/215] overflow-hidden bg-raised',
    '[class.animate-pulse]': "state() === 'loading'",
  },
})
export class Cover {
  readonly src = input.required<string>();
  readonly name = input.required<string>();
  protected readonly state = linkedSignal<string, 'loading' | 'loaded' | 'failed'>({
    source: this.src,
    computation: () => 'loading',
  });
}
