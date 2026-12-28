import { afterEach, beforeEach, expect, test } from "vitest";
import { DEMO_PASSWORD, DemoStore } from "../server/demoStore.ts";
import { hashPassword } from "../server/password.ts";
import { startApp } from "./helpers.ts";

let app: Awaited<ReturnType<typeof startApp>>;
beforeEach(async () => { app = await startApp(new DemoStore(hashPassword)); });
afterEach(() => app.close());

test("nothing personal without a login", async () => {
  const guest = app.browser();
  for (const path of ["/me", "/couriers", "/admin/log"]) expect((await guest.send(path)).status, path).toBe(401);
  expect((await guest.send("/password", { current: "a", next: "New-pass1" })).status).toBe(401);
});

test("login, profile, logout", async () => {
  const user = app.browser();
  const login = await user.login("phantom", DEMO_PASSWORD);
  expect(login.status).toBe(200);
  expect(login.set).toMatch(/HttpOnly/);
  expect(login.set).toMatch(/SameSite=Strict/);
  const me = await user.send("/me");
  expect(me.data).toMatchObject({ username: "Phantom", items: [2, 1, 14, 3, 0], courier: { done: 27, place: 2 } });
  expect(JSON.stringify(me.data)).not.toMatch(/hash|salt|password/);
  await user.send("/logout", {});
  expect((await user.send("/me")).status).toBe(401);
});

test("the old cookie is dead after logout, not only removed from the browser", async () => {
  const user = app.browser();
  const cookie = (await user.login("Phantom", DEMO_PASSWORD)).set!.split(";")[0]!;
  await user.send("/logout", {});
  expect((await app.browser().send("/me", undefined, { cookie })).status).toBe(401);
});

test("a wrong name and a wrong password look the same", async () => {
  const a = await app.browser().login("Phantom", "wrong");
  const b = await app.browser().login("Nobody", "wrong");
  expect([a.status, a.data]).toEqual([b.status, b.data]);
  expect(a.data).toEqual({ error: "wrong_login" });
});

test("five wrong passwords, then even the right one has to wait; parallel requests do not help", async () => {
  const answers = await Promise.all(Array.from({ length: 12 }, () => app.browser().login("Phantom", "wrong")));
  expect(answers.filter(a => a.status === 401)).toHaveLength(5);
  expect(answers.filter(a => a.status === 429)).toHaveLength(7);
  expect((await app.browser().login("PHANTOM", DEMO_PASSWORD)).status).toBe(429);
  expect((await app.browser().login("Alex_Stone", DEMO_PASSWORD)).status).toBe(200);
});

test("the log is only for admins", async () => {
  const player = app.browser(), admin = app.browser();
  await player.login("Alex_Stone", DEMO_PASSWORD);
  await admin.login("Phantom", DEMO_PASSWORD);
  expect((await player.send("/admin/log")).status).toBe(403);
  expect((await admin.send("/admin/log")).data.entries).toHaveLength(8);
  const filtered = await admin.send("/admin/log?action=ban&name=orlov");
  expect(filtered.data.entries).toMatchObject([{ admin: "Phantom", target: "Viktor_Orlov" }]);
  for (const query of ["action=drop", "before=abc", "before=-1", "name=" + "x".repeat(25), "name[]=a"]) {
    expect((await admin.send("/admin/log?" + query)).status, query).toBeLessThan(500);
  }
  expect((await admin.send("/admin/log?action=drop")).status).toBe(400);
});

test("a new password ends the other sessions and keeps this one", async () => {
  const here = app.browser(), there = app.browser();
  await here.login("Phantom", DEMO_PASSWORD);
  await there.login("Phantom", DEMO_PASSWORD);
  expect((await here.send("/password", { current: "wrong", next: "New-pass1" })).data).toEqual({ error: "wrong_password" });
  expect((await here.send("/password", { current: DEMO_PASSWORD, next: "short" })).status).toBe(400);
  expect((await here.send("/password", { current: DEMO_PASSWORD, next: "New-pass1" })).status).toBe(204);
  expect((await here.send("/me")).status).toBe(200);
  expect((await there.send("/me")).status).toBe(401);
  expect((await app.browser().login("Phantom", DEMO_PASSWORD)).status).toBe(401);
  expect((await app.browser().login("Phantom", "New-pass1")).status).toBe(200);
});

test("requests from another site and broken requests are refused", async () => {
  const user = app.browser();
  const body = { username: "Phantom", password: DEMO_PASSWORD };
  expect((await user.send("/login", body, { origin: "https://evil.example" })).status).toBe(403);
  expect((await user.send("/login", body, { origin: "null" })).status).toBe(403);
  expect((await user.send("/login", "{broken")).status).toBe(400);
  expect((await user.send("/login", "username=Phantom", { "Content-Type": "application/x-www-form-urlencoded" })).status).toBe(400);
  expect((await user.send("/login", { username: { a: 1 }, password: ["x"] })).status).toBe(400);
  expect((await user.send("/login", { username: "a", password: "x".repeat(5000) })).status).toBe(413);
  expect((await user.send("/unknown")).status).toBe(404);
});
