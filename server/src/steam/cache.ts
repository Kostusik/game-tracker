interface Entry<T> {
  value: T;
  expiresAt: number;
}

/**
 * In-memory TTL cache that also
 *  - shares one request between concurrent callers of the same key, and
 *  - keeps expired entries, to serve them when a refresh fails.
 */
export class TtlCache<T> {
  private readonly entries = new Map<string, Entry<T>>();
  private readonly inFlight = new Map<string, Promise<T>>();

  constructor(
    private readonly ttlMs: number,
    private readonly maxEntries: number,
    private readonly serveStaleOn: (error: unknown) => boolean,
  ) {}

  async get(key: string, load: () => Promise<T>): Promise<T> {
    const cached = this.entries.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.value;

    let pending = this.inFlight.get(key);
    if (!pending) {
      pending = load()
        .then((value) => {
          this.store(key, value);
          return value;
        })
        .finally(() => this.inFlight.delete(key));
      this.inFlight.set(key, pending);
    }

    try {
      return await pending;
    } catch (error) {
      if (cached && this.serveStaleOn(error)) return cached.value;
      throw error;
    }
  }

  private store(key: string, value: T): void {
    this.entries.delete(key); // re-insert at the end: Map order is eviction order
    this.entries.set(key, { value, expiresAt: Date.now() + this.ttlMs });
    if (this.entries.size > this.maxEntries) {
      this.entries.delete(this.entries.keys().next().value!);
    }
  }
}
