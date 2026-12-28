import mysql from "mysql2/promise";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { ITEM_COUNT } from "../shared/api.ts";
import type { Courier, LogEntry, Player } from "../shared/api.ts";
import type { Account, LogFilter, Store } from "./store.ts";

type Row<T> = T & RowDataPacket;
const ACCOUNT = "SELECT id, username, password AS hash, salt FROM users WHERE ";

export class MySqlStore implements Store {
  private readonly pool: mysql.Pool;

  constructor(options: mysql.PoolOptions) {
    this.pool = mysql.createPool({ ...options, connectionLimit: 5, charset: "utf8mb4" });
  }

  close() {
    return this.pool.end();
  }

  private async rows<T>(sql: string, values: (string | number)[] = []) {
    const [rows] = await this.pool.execute<Row<T>[]>(sql, values);
    return rows;
  }

  async accountByName(username: string) {
    return (await this.rows<Account>(ACCOUNT + "username = ?", [username]))[0] ?? null;
  }

  async accountById(id: number) {
    return (await this.rows<Account>(ACCOUNT + "id = ?", [id]))[0] ?? null;
  }

  async isAdmin(id: number) {
    return (await this.rows("SELECT 1 FROM users WHERE id = ? AND admin > 0", [id])).length > 0;
  }

  async player(id: number): Promise<Player | null> {
    const [user] = await this.rows<{
      username: string; money: number; donate: number; skin: number; admin: number;
      faction_id: number; faction_rank: number; job_done: number; job_earned: number;
    }>("SELECT username, money, donate, skin, admin, faction_id, faction_rank, job_done, job_earned FROM users WHERE id = ?", [id]);
    if (!user) return null;

    const [items, bans, better] = await Promise.all([
      this.rows<{ item_id: number; amount: number }>("SELECT item_id, amount FROM player_items WHERE username = ?", [user.username]),
      this.rows<{ reason: string; admin: string; time: number }>(
        "SELECT reason, admin, time FROM bans WHERE username = ? ORDER BY id DESC LIMIT 1", [user.username]),
      this.rows<{ n: number }>(
        "SELECT COUNT(*) AS n FROM users WHERE job_done > ? OR (job_done = ? AND (job_earned > ? OR (job_earned = ? AND id < ?)))",
        [user.job_done, user.job_done, user.job_earned, user.job_earned, id]),
    ]);

    const amounts = Array<number>(ITEM_COUNT).fill(0);
    for (const { item_id, amount } of items) if (item_id >= 0 && item_id < ITEM_COUNT) amounts[item_id] = amount;
    const ban = bans[0];
    return {
      username: user.username,
      money: user.money,
      donate: user.donate,
      skin: user.skin,
      isAdmin: user.admin > 0,
      faction: { id: user.faction_id, rank: user.faction_rank },
      courier: { done: user.job_done, earned: user.job_earned, place: user.job_done > 0 ? better[0]!.n + 1 : null },
      items: amounts,
      ban: ban ? { reason: ban.reason, admin: ban.admin, time: ban.time } : null,
    };
  }

  topCouriers(limit: number): Promise<Courier[]> {
    return this.rows<Courier>(
      "SELECT username, faction_id AS factionId, job_done AS done, job_earned AS earned FROM users " +
      `WHERE job_done > 0 ORDER BY job_done DESC, job_earned DESC, id LIMIT ${Number(limit)}`);
  }

  adminLog({ action, name, before, limit }: LogFilter): Promise<LogEntry[]> {
    const where: string[] = [];
    const values: (string | number)[] = [];
    if (action) { where.push("action = ?"); values.push(action); }
    if (name) {
      // "_" is common in RP names and is a wildcard in LIKE.
      const like = "%" + name.replace(/[\\%_]/g, "\\$&") + "%";
      where.push("(admin LIKE ? OR target LIKE ?)");
      values.push(like, like);
    }
    if (before) { where.push("id < ?"); values.push(before); }
    return this.rows<LogEntry>(
      "SELECT id, admin, action, target, details, time FROM admin_log " +
      (where.length ? `WHERE ${where.join(" AND ")} ` : "") + `ORDER BY id DESC LIMIT ${Number(limit)}`, values);
  }

  async changePassword(account: Account, hash: string, salt: string) {
    const [result] = await this.pool.execute<ResultSetHeader>(
      "UPDATE users SET password = ?, salt = ? WHERE id = ? AND password = ?", [hash, salt, account.id, account.hash]);
    return result.affectedRows === 1;
  }
}
