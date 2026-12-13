import { Injectable, signal } from '@angular/core';

interface Toast {
  id: number;
  kind: 'success' | 'error';
  text: string;
}

const VISIBLE_MS = 5000;

@Injectable({ providedIn: 'root' })
export class Toasts {
  private nextId = 0;
  readonly items = signal<Toast[]>([]);

  success(text: string): void {
    this.show('success', text);
  }

  error(text: string): void {
    this.show('error', text);
  }

  dismiss(id: number): void {
    this.items.update((items) => items.filter((t) => t.id !== id));
  }

  private show(kind: Toast['kind'], text: string): void {
    const id = this.nextId++;
    this.items.update((items) => [...items.slice(-2), { id, kind, text }]);
    setTimeout(() => this.dismiss(id), VISIBLE_MS);
  }
}
