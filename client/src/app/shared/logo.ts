import { Component } from '@angular/core';

@Component({
  selector: 'app-logo',
  template: `
    <svg viewBox="0 0 20 19" class="h-[1.1rem] text-accent" fill="currentColor" aria-hidden="true">
      <rect width="20" height="5" />
      <rect y="7" width="13" height="5" opacity=".55" />
      <rect y="14" width="7" height="5" opacity=".25" />
    </svg>
    <span>Game Tracker</span>
  `,
  host: {
    class: 'inline-flex items-center gap-2.5 font-display text-lg font-semibold whitespace-nowrap',
  },
})
export class Logo {}
