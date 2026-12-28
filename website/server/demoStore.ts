import type { Courier, LogEntry, Player } from "../shared/api.ts";
import type { Account, LogFilter, Store } from "./store.ts";

export const DEMO_PASSWORD = "demo1234";

interface DemoUser extends Account {
  player: Omit<Player, "username">;
}

/** Made-up players in memory: shows the site without MySQL and serves the tests. */
export class DemoStore implements Store {
  private readonly users: DemoUser[];
  private readonly log: LogEntry[] = LOG;

  /** The hash comes from outside because the online demo runs in a browser, without node:crypto. */
  constructor(hash: (password: string, salt: string) => string) {
    this.users = USERS.map(u => ({ ...u, hash: hash(DEMO_PASSWORD, u.salt) }));
  }

  private find(id: number) {
    return this.users.find(u => u.id === id) ?? null;
  }

  private ranking() {
    return this.users.filter(u => u.player.courier.done > 0)
      .sort((a, b) => b.player.courier.done - a.player.courier.done || b.player.courier.earned - a.player.courier.earned);
  }

  async accountByName(username: string) {
    const found = this.users.find(u => u.username.toLowerCase() === username.toLowerCase());
    return found ? { ...found } : null;
  }

  async accountById(id: number) {
    const found = this.find(id);
    return found ? { ...found } : null;
  }

  async isAdmin(id: number) {
    return this.find(id)?.player.isAdmin ?? false;
  }

  async player(id: number): Promise<Player | null> {
    const found = this.find(id);
    if (!found) return null;
    const place = this.ranking().indexOf(found) + 1;
    return { username: found.username, ...found.player, courier: { ...found.player.courier, place: place || null } };
  }

  async topCouriers(limit: number): Promise<Courier[]> {
    return this.ranking().slice(0, limit).map(({ username, player }) => (
      { username, factionId: player.faction.id, done: player.courier.done, earned: player.courier.earned }));
  }

  async adminLog({ action, name, before, limit }: LogFilter) {
    const part = name?.toLowerCase();
    return this.log.filter(e => (!action || e.action === action) && (!before || e.id < before)
      && (!part || e.admin.toLowerCase().includes(part) || e.target.toLowerCase().includes(part))).slice(0, limit);
  }

  async changePassword(account: Account, hash: string, salt: string) {
    const found = this.find(account.id);
    if (!found || found.hash !== account.hash) return false;
    Object.assign(found, { hash, salt });
    return true;
  }
}

function ago(minutes: number) {
  return Math.floor(Date.now() / 1000) - minutes * 60;
}

function user(id: number, username: string, data: {
  money: number; donate: number; skin: number; isAdmin?: boolean; faction: [number, number];
  courier: [number, number]; items: number[]; ban?: Player["ban"];
}): Omit<DemoUser, "hash"> {
  const salt = `demoSalt${id}`;
  const { faction: [factionId, rank], courier: [done, earned], isAdmin = false, ban = null, ...rest } = data;
  return {
    id, username, salt,
    player: { ...rest, isAdmin, ban, faction: { id: factionId, rank }, courier: { done, earned, place: null } },
  };
}

const USERS = [
  user(1, "Phantom", { money: 48_250, donate: 120, skin: 294, isAdmin: true, faction: [1, 4], courier: [27, 24_310], items: [2, 1, 14, 3, 0] }),
  user(2, "Alex_Stone", { money: 9_400, donate: 0, skin: 0, faction: [2, 2], courier: [53, 61_870], items: [0, 0, 5, 1, 2] }),
  user(3, "Maria_Lopez", { money: 31_000, donate: 40, skin: 0, isAdmin: true, faction: [3, 5], courier: [12, 9_760], items: [6, 0, 0, 0, 0] }),
  user(4, "Viktor_Orlov", { money: 700, donate: 0, skin: 0, faction: [0, 0], courier: [4, 2_890], items: [0, 0, 0, 0, 0],
    ban: { reason: "speed hack", admin: "Phantom", time: ago(130) } }),
  user(5, "Sam_Carter", { money: 5_000, donate: 0, skin: 0, faction: [0, 0], courier: [0, 0], items: [2, 0, 0, 0, 0] }),
];

const LOG: LogEntry[] = ([
  ["Phantom", "money", "Alex_Stone", "$5000 -> $10000"], ["Phantom", "ban", "Viktor_Orlov", "speed hack"],
  ["Maria_Lopez", "item", "Sam_Carter", "Medkit x2"], ["Maria_Lopez", "goto", "Sam_Carter", ""],
  ["Phantom", "faction", "Alex_Stone", "Mafia, rank 2"], ["Phantom", "kick", "Viktor_Orlov", ""],
  ["Maria_Lopez", "health", "Alex_Stone", "100"], ["Phantom", "donate", "Maria_Lopez", "+40"],
] as const).map(([admin, action, target, details], i, all) => ({ id: all.length - i, admin, action, target, details, time: ago(5 + i * 97) }));
