/** Counts password attempts. An attempt is counted before the check, so parallel requests cannot slip through. */
export class Limiter {
  private readonly items = new Map<string, { count: number; resetAt: number }>();
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly now: () => number;

  constructor(limit: number, windowMs: number, now: () => number = Date.now) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.now = now;
  }

  /** Returns false when there are no attempts left. */
  take(key: string) {
    const now = this.now();
    if (this.items.size > 10_000) for (const [k, v] of this.items) if (v.resetAt <= now) this.items.delete(k);
    let item = this.items.get(key);
    if (!item || item.resetAt <= now) this.items.set(key, item = { count: 0, resetAt: now + this.windowMs });
    if (item.count >= this.limit) return false;
    item.count++;
    return true;
  }

  /** Gives back the attempt of a correct password. */
  giveBack(key: string) {
    const item = this.items.get(key);
    if (item && item.count > 0) item.count--;
  }

  clear(key: string) {
    this.items.delete(key);
  }
}
