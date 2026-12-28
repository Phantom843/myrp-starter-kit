import type { Courier, LogEntry, Player } from "../shared/api.ts";

export interface Account {
  id: number;
  username: string;
  hash: string;
  salt: string;
}

export interface LogFilter {
  action?: string;
  name?: string;
  /** Only entries older than this id. */
  before?: number;
  limit: number;
}

/** Everything the site needs from the data. There are two: MySqlStore and DemoStore. */
export interface Store {
  accountByName(username: string): Promise<Account | null>;
  accountById(id: number): Promise<Account | null>;
  player(id: number): Promise<Player | null>;
  isAdmin(id: number): Promise<boolean>;
  topCouriers(limit: number): Promise<Courier[]>;
  adminLog(filter: LogFilter): Promise<LogEntry[]>;
  /** False if the password was changed by somebody else in the meantime. */
  changePassword(account: Account, hash: string, salt: string): Promise<boolean>;
}
