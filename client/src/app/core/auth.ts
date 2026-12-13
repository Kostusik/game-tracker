import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

interface Session {
  token: string;
  user: { id: number; email: string };
}

const STORAGE_KEY = 'game-tracker.session';

/** Public on purpose: shown on the sign-in page. Matches server/src/db/demo-data.ts. */
export const DEMO_CREDENTIALS = { email: 'demo@example.com', password: 'demo1234' };

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly session = signal(readSession());

  readonly token = computed(() => this.session()?.token ?? null);
  readonly email = computed(() => this.session()?.user.email ?? null);

  login(email: string, password: string): Observable<Session> {
    return this.authenticate('login', email, password);
  }

  register(email: string, password: string): Observable<Session> {
    return this.authenticate('register', email, password);
  }

  logout(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.session.set(null);
    void this.router.navigateByUrl('/login');
  }

  private authenticate(
    action: 'login' | 'register',
    email: string,
    password: string,
  ): Observable<Session> {
    return this.http.post<Session>(`/api/auth/${action}`, { email, password }).pipe(
      tap((session) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
        this.session.set(session);
      }),
    );
  }
}

function readSession(): Session | null {
  try {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Session | null;
    return session?.token && session.user?.email ? session : null;
  } catch {
    return null;
  }
}
