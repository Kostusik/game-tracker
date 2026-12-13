import { Routes } from '@angular/router';
import { signedIn, signedOut } from './core/guards';

const authPage = () => import('./auth/auth-page').then((m) => m.AuthPage);

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Мої ігри | Game Tracker',
    canActivate: [signedIn],
    loadComponent: () => import('./library/library-page').then((m) => m.LibraryPage),
  },
  {
    path: 'login',
    title: 'Вхід | Game Tracker',
    canActivate: [signedOut],
    loadComponent: authPage,
    data: { mode: 'login' },
  },
  {
    path: 'register',
    title: 'Реєстрація | Game Tracker',
    canActivate: [signedOut],
    loadComponent: authPage,
    data: { mode: 'register' },
  },
  { path: '**', redirectTo: '' },
];
