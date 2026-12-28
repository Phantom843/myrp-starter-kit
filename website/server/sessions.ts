import { randomBytes } from "node:crypto";

export const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;

/** Sessions live in memory: a restart of the site logs everybody out, and no extra table is needed. */
export class Sessions {
  private readonly items = new Map<string, { userId: number; expires: number }>();
  private readonly now: () => number;

  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  create(userId: number) {
    for (const [token, session] of this.items) if (session.expires <= this.now()) this.items.delete(token);
    const token = randomBytes(32).toString("base64url");
    this.items.set(token, { userId, expires: this.now() + SESSION_TTL });
    return token;
  }

  userId(token: string | undefined) {
    const session = token ? this.items.get(token) : undefined;
    return session && session.expires > this.now() ? session.userId : null;
  }

  remove(token: string | undefined) {
    if (token) this.items.delete(token);
  }

  removeUser(userId: number) {
    for (const [token, session] of this.items) if (session.userId === userId) this.items.delete(token);
  }
}
