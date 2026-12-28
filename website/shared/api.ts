// Types shared by the server and the pages, so both sides always agree on the format.

export interface Player {
  username: string;
  money: number;
  donate: number;
  skin: number;
  isAdmin: boolean;
  faction: { id: number; rank: number };
  courier: { done: number; earned: number; place: number | null };
  /** Amounts by item id, the same order as gItemNames in config.pwn. */
  items: number[];
  ban: { reason: string; admin: string; time: number } | null;
}

export interface Courier {
  username: string;
  factionId: number;
  done: number;
  earned: number;
}

export interface LogEntry {
  id: number;
  admin: string;
  action: string;
  target: string;
  details: string;
  time: number;
}

export interface LogPage {
  entries: LogEntry[];
  hasMore: boolean;
}

export interface Status {
  demo: boolean;
  /** null: the game server does not answer. */
  game: { players: number; maxPlayers: number } | null;
}

export type ErrorCode =
  | "bad_input" | "wrong_login" | "wrong_password" | "too_many_attempts"
  | "unauthorized" | "forbidden" | "not_found" | "server_error";

export const LOG_ACTIONS = ["kick", "ban", "goto", "get", "health", "money", "donate", "item", "faction"] as const;

export const ITEM_COUNT = 5;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 64;

// The same rules as in gamemodes/myrp/config.pwn
const JOB_RANK_STEP = 10;
const JOB_MAX_RANK = 5;

export function courierRank(done: number) {
  const rank = Math.min(Math.floor(done / JOB_RANK_STEP) + 1, JOB_MAX_RANK);
  const isMax = rank === JOB_MAX_RANK;
  return { rank, isMax, step: JOB_RANK_STEP, progress: isMax ? JOB_RANK_STEP : done % JOB_RANK_STEP };
}

/** The game sends text in a Windows code page, so only Latin characters work in both places. */
export function isValidNewPassword(password: string) {
  return password.length >= PASSWORD_MIN && password.length <= PASSWORD_MAX && /^[\x21-\x7e]+$/.test(password);
}
