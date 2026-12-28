// Runs only when TEST_DB_PORT names a MySQL/MariaDB for tests: it creates and drops the database `myrp_test` there.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import mysql from "mysql2/promise";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { MySqlStore } from "../server/mysqlStore.ts";
import { hashPassword } from "../server/password.ts";
import { startApp } from "./helpers.ts";

const port = Number(process.env.TEST_DB_PORT);
const DB = "myrp_test";
const sql = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8").replaceAll("samp_db", DB);

describe.skipIf(!port)("with a real database", () => {
  let root: mysql.Connection, store: MySqlStore, app: Awaited<ReturnType<typeof startApp>>;

  beforeAll(async () => {
    root = await mysql.createConnection({ host: "127.0.0.1", port, user: "root", password: process.env.TEST_DB_PASSWORD, multipleStatements: true });
    await root.query(`DROP DATABASE IF EXISTS ${DB}; DROP USER IF EXISTS 'myrp_web'@'127.0.0.1'`);
    await root.query(sql("../../database.sql"));
    await root.query(sql("../db-user.sql").replaceAll("CHOOSE_A_PASSWORD", "test"));
    const salt = "AbCdEfGhJkLmNpQr";
    await root.query("INSERT INTO users (id, username, password, salt, money, admin, faction_id, faction_rank, job_done, job_earned) VALUES ?", [[
      [1, "New_Hash", hashPassword("secret12", salt), salt, 777, 1, 1, 3, 12, 900],
      [2, "Old_Md5", createHash("md5").update("oldpass").digest("hex"), "", 5000, 0, 0, 0, 12, 950],
      [3, "NewXHash", hashPassword("secret12", salt), salt, 1, 0, 0, 0, 0, 0],
    ]]);
    await root.query("INSERT INTO player_items (username, item_id, amount) VALUES ('New_Hash', 2, 14), ('New_Hash', 99, 5)");
    await root.query("INSERT INTO bans (username, reason, admin, time) VALUES ('Old_Md5', 'speed hack', 'New_Hash', 1700000000)");
    await root.query("INSERT INTO admin_log (admin, action, target, details, time) VALUES ?",
      [Array.from({ length: 25 }, (_, i) => ["New_Hash", i % 5 ? "money" : "ban", i === 0 ? "NewXHash" : "Old_Md5", `n${i + 1}`, 1700000000 + i])]);
    // The site works with the limited user from db-user.sql, not with root.
    store = new MySqlStore({ host: "127.0.0.1", port, user: "myrp_web", password: "test", database: DB });
    app = await startApp(store);
  });

  afterAll(async () => {
    await app?.close();
    await store?.close();
    await root?.query(`DROP DATABASE IF EXISTS ${DB}; DROP USER IF EXISTS 'myrp_web'@'127.0.0.1'`);
    await root?.end();
  });

  test("profile", async () => {
    const { data } = await app.browser().login("New_Hash", "secret12");
    expect(data).toEqual({
      username: "New_Hash", money: 777, donate: 0, skin: 0, isAdmin: true, faction: { id: 1, rank: 3 },
      courier: { done: 12, earned: 900, place: 2 }, items: [0, 0, 14, 0, 0], ban: null,
    });
  });

  test("an old MD5 account can log in, change the password and then has SHA-256", async () => {
    const user = app.browser();
    expect((await user.login("Old_Md5", "oldpass")).data).toMatchObject({ ban: { reason: "speed hack" }, courier: { place: 1 } });
    expect((await user.send("/password", { current: "oldpass", next: "New-pass1" })).status).toBe(204);
    const [rows] = await root.query<mysql.RowDataPacket[]>(`SELECT password, salt, money FROM ${DB}.users WHERE id = 2`);
    expect(rows[0]!.salt).toMatch(/^\w{16}$/);
    expect(rows[0]).toMatchObject({ password: hashPassword("New-pass1", rows[0]!.salt), money: 5000 });
  });

  test("log: pages, filters and _ is not a wildcard", async () => {
    const admin = app.browser();
    await admin.login("New_Hash", "secret12");
    const first = (await admin.send("/admin/log")).data;
    expect([first.entries.length, first.hasMore, first.entries[0].details]).toEqual([20, true, "n25"]);
    const rest = (await admin.send(`/admin/log?before=${first.entries.at(-1).id}`)).data;
    expect([rest.entries.length, rest.hasMore, rest.entries.at(-1).details]).toEqual([5, false, "n1"]);
    expect((await admin.send("/admin/log?action=ban")).data.entries).toHaveLength(5);
    expect((await admin.send("/admin/log?name=NewXHash")).data.entries).toHaveLength(1);
    expect((await admin.send("/admin/log?name=x_h")).data.entries).toHaveLength(0);
    expect((await admin.send(`/admin/log?name=${encodeURIComponent("' OR 1=1 -- ")}`)).data.entries).toHaveLength(0);
  });

  test("rights taken away work at once", async () => {
    const admin = app.browser();
    await admin.login("New_Hash", "secret12");
    await root.query(`UPDATE ${DB}.users SET admin = 0 WHERE id = 1`);
    expect((await admin.send("/admin/log")).status).toBe(403);
  });

  test("SQL in the login form is only text", async () => {
    expect((await app.browser().login("' OR 1=1 -- ", "x")).status).toBe(401);
  });

  test("the database user of the site cannot change money", async () => {
    const site = await mysql.createConnection({ host: "127.0.0.1", port, user: "myrp_web", password: "test", database: DB });
    await expect(site.query("UPDATE users SET money = 1000000")).rejects.toThrow(/denied/);
    await expect(site.query("DELETE FROM bans")).rejects.toThrow(/denied/);
    await site.end();
  });
});
