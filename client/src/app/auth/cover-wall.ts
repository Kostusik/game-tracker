import { Component } from '@angular/core';
import { STATUS_LABELS, Status } from '../core/models';
import { Cover } from '../shared/cover';
import { Icon } from '../shared/icon';

const CDN = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/';

interface Tile {
  name: string;
  src: string;
  status?: Status;
  rating?: number;
}

const COLUMNS: Tile[][] = [
  [
    { name: 'Celeste', src: CDN + '504230/header.jpg' },
    { name: 'ELDEN RING', src: CDN + '1245620/header.jpg', status: 'planned' },
    { name: 'Terraria', src: CDN + '105600/header.jpg' },
    { name: 'Dead Cells', src: CDN + '588650/header.jpg' },
    {
      name: 'Cyberpunk 2077',
      src: CDN + '1091500/e9047d8ec47ae3d94bb8b464fb0fc9e9972b4ac7/header.jpg',
    },
    { name: 'Cuphead', src: CDN + '268910/header.jpg' },
    {
      name: 'Hollow Knight',
      src: CDN + '367520/3c3489495136b26b34f8a9543c7f5645b99d388c/header.jpg',
    },
  ],
  [
    { name: 'Red Dead Redemption 2', src: CDN + '1174180/header.jpg' },
    { name: 'Subnautica', src: CDN + '264710/header.jpg' },
    { name: 'Hades', src: CDN + '1145360/header.jpg', status: 'completed', rating: 9 },
    { name: 'Horizon Zero Dawn', src: CDN + '1151640/header.jpg' },
    { name: 'Stardew Valley', src: CDN + '413150/header.jpg', status: 'playing' },
    { name: 'Portal 2', src: CDN + '620/faffc0f560786e2f05104a8d2fac837c6969bf13/header.jpg' },
    {
      name: 'Outer Wilds',
      src: CDN + '753640/079ae4a7ff4b5875adc5c63c4c0b84e5a3e6966b/header.jpg',
    },
  ],
];

/** Decorative: dimmed covers with a few "tracked" ones lit up. */
@Component({
  selector: 'app-cover-wall',
  imports: [Cover, Icon],
  template: `
    <div class="absolute inset-y-[-12%] left-10 flex w-[46rem] -rotate-6 gap-4">
      @for (column of columns; track $index) {
        <div class="flex flex-1 flex-col gap-4" [class.-mt-24]="$odd">
          @for (tile of column; track tile.name) {
            @if (tile.status; as status) {
              <div class="rounded-lg border-2 border-accent bg-surface">
                <app-cover [src]="tile.src" [name]="tile.name" class="rounded-t-md" />
                <p class="flex items-center gap-2 px-3 py-2.5 text-sm">
                  <app-icon [name]="status" class="size-4 text-accent" />
                  {{ labels[status] }}
                  @if (tile.rating) {
                    <span class="ml-auto font-display font-semibold">{{ tile.rating }}/10</span>
                  }
                </p>
              </div>
            } @else {
              <app-cover
                [src]="tile.src"
                [name]="tile.name"
                class="rounded-lg opacity-25 grayscale"
              />
            }
          }
        </div>
      }
    </div>
  `,
  host: { class: 'relative block overflow-hidden', 'aria-hidden': 'true' },
})
export class CoverWall {
  protected readonly columns = COLUMNS;
  protected readonly labels = STATUS_LABELS;
}
