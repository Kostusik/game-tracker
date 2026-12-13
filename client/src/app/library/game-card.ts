import { Component, computed, input, output } from '@angular/core';
import { Game, STATUSES, STATUS_LABELS, Status, steamUrl } from '../core/models';
import { Cover } from '../shared/cover';
import { Icon } from '../shared/icon';

const dateFormat = new Intl.DateTimeFormat('uk', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

@Component({
  selector: 'app-game-card',
  imports: [Cover, Icon],
  templateUrl: './game-card.html',
  host: { class: 'block h-full' },
})
export class GameCard {
  readonly game = input.required<Game>();
  readonly statusChange = output<Status>();
  readonly edit = output<void>();
  readonly remove = output<void>();

  protected readonly statuses = STATUSES;
  protected readonly labels = STATUS_LABELS;
  protected readonly url = computed(() => steamUrl(this.game().appid));
  protected readonly added = computed(() => dateFormat.format(new Date(this.game().addedAt)));

  protected changeStatus(event: Event): void {
    this.statusChange.emit((event.target as HTMLSelectElement).value as Status);
  }
}
