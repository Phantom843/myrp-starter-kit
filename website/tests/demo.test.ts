// @vitest-environment jsdom
import { expect, test } from "vitest";
import { DEMO_PASSWORD } from "../server/demoStore.ts";
import { demoServer } from "../src/demoServer.ts";

const ask = async (path: string, body?: Record<string, string>) => {
  const response = await demoServer(path, body);
  return [response.status, response.status === 204 ? null : await response.json()] as const;
};

test("the online demo answers like the server", async () => {
  expect(await ask("/me")).toEqual([401, { error: "unauthorized" }]);
  expect(await ask("/login", { username: "Phantom", password: "wrong" })).toEqual([401, { error: "wrong_login" }]);
  expect((await ask("/login", { username: "phantom", password: DEMO_PASSWORD }))[1]).toMatchObject({ username: "Phantom", courier: { place: 2 } });
  expect((await ask("/couriers"))[1]).toHaveLength(4);
  expect((await ask("/admin/log?action=ban&name="))[1]).toMatchObject({ entries: [{ target: "Viktor_Orlov" }], hasMore: false });
  expect((await ask("/admin/log?action=&name=&before=3"))[1].entries).toHaveLength(2);

  expect(await ask("/password", { current: "wrong", next: "newpass99" })).toEqual([403, { error: "wrong_password" }]);
  expect((await ask("/password", { current: DEMO_PASSWORD, next: "newpass99" }))[0]).toBe(204);
  await ask("/logout", {});
  expect((await ask("/me"))[0]).toBe(401);
  expect((await ask("/login", { username: "Phantom", password: "newpass99" }))[0]).toBe(200);

  await ask("/login", { username: "Sam_Carter", password: DEMO_PASSWORD });
  expect(await ask("/admin/log")).toEqual([403, { error: "forbidden" }]);
});
