import type { GameStatus } from '../games/schema.js';

export const DEMO_EMAIL = 'demo@example.com';
export const DEMO_PASSWORD = 'demo1234';

interface DemoGame {
  appid: number;
  name: string;
  /** Path under the Steam CDN's /steam/apps/ folder, as returned by appdetails. */
  cover: string;
  status: GameStatus;
  rating?: number;
  note?: string;
}

const CDN = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/';

const games: DemoGame[] = [
  { appid: 1030300, name: 'Hollow Knight: Silksong', cover: '1030300/825cc71ed73a41c2c172be2ed8c4d970838a4720/header.jpg', status: 'playing', note: 'Другий акт. Повернутися до боса в Цитаделі.' },
  { appid: 1086940, name: "Baldur's Gate 3", cover: '1086940/48a2fcbda8565bb45025e98fd8ebde8a7203f6a0/header.jpg', status: 'playing', rating: 10, note: 'Проходимо вдвох у кооперативі, третій акт.' },
  { appid: 753640, name: 'Outer Wilds', cover: '753640/079ae4a7ff4b5875adc5c63c4c0b84e5a3e6966b/header.jpg', status: 'completed', rating: 10, note: 'Хотів би забути все й пройти ще раз.' },
  { appid: 1174180, name: 'Red Dead Redemption 2', cover: '1174180/header.jpg', status: 'planned' },
  { appid: 1145360, name: 'Hades', cover: '1145360/header.jpg', status: 'completed', rating: 9, note: 'Епілог відкрито, понад 80 забігів.' },
  { appid: 632470, name: 'Disco Elysium - The Final Cut', cover: '632470/816ea59d6d8ac525f79a07c3a7afa94eddb3437c/header.jpg', status: 'planned', note: 'Почати, коли буде вільний тиждень.' },
  { appid: 620, name: 'Portal 2', cover: '620/faffc0f560786e2f05104a8d2fac837c6969bf13/header.jpg', status: 'completed', rating: 10 },
  { appid: 413150, name: 'Stardew Valley', cover: '413150/header.jpg', status: 'playing', rating: 8, note: 'Третій рік на фермі.' },
  { appid: 1245620, name: 'ELDEN RING', cover: '1245620/header.jpg', status: 'planned' },
  { appid: 367520, name: 'Hollow Knight', cover: '367520/3c3489495136b26b34f8a9543c7f5645b99d388c/header.jpg', status: 'completed', rating: 9 },
  { appid: 264710, name: 'Subnautica', cover: '264710/header.jpg', status: 'completed', rating: 8, note: 'Глибше 900 метрів було справді страшно.' },
  { appid: 504230, name: 'Celeste', cover: '504230/header.jpg', status: 'completed', rating: 9 },
  { appid: 268910, name: 'Cuphead', cover: '268910/header.jpg', status: 'planned' },
  { appid: 588650, name: 'Dead Cells', cover: '588650/header.jpg', status: 'completed', rating: 7 },
];

/** Newest first. */
export const demoGames = games.map(({ cover, ...game }) => ({ ...game, coverUrl: CDN + cover }));
