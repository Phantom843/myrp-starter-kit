import { isValidNewPassword } from "../shared/api.ts";
import type { ErrorCode, LogPage, Status } from "../shared/api.ts";
import { DemoStore } from "../server/demoStore.ts";

// Answers instead of the server in the online demo (npm run build:pages), where only files are hosted.
// Everything stays in this tab. The checks that protect real accounts are in server/app.ts.

const KEY = "myrp_demo_user";
const LOG_PAGE = 20;
const plain = (password: string) => password;   // made-up accounts with a public password: nothing to hide
const store = new DemoStore(plain);

const ok = (data: unknown) => Response.json(data);
const done = () => new Response(null, { status: 204 });
const fail = (status: number, error: ErrorCode) => Response.json({ error }, { status });

export async function demoServer(path: string, body: Record<string, string> = {}): Promise<Response> {
  const url = new URL(path, "http://demo");
  if (url.pathname === "/status") return ok({ demo: true, game: { players: 5, maxPlayers: 50 } } satisfies Status);

  if (url.pathname === "/login") {
    const account = await store.accountByName((body.username ?? "").trim());
    if (!account || account.hash !== body.password) return fail(401, "wrong_login");
    sessionStorage.setItem(KEY, String(account.id));
    return ok(await store.player(account.id));
  }
  if (url.pathname === "/logout") {
    sessionStorage.removeItem(KEY);
    return done();
  }

  const id = Number(sessionStorage.getItem(KEY));
  const account = await store.accountById(id);
  if (!account) return fail(401, "unauthorized");

  switch (url.pathname) {
    case "/me": return ok(await store.player(id));
    case "/couriers": return ok(await store.topCouriers(10));
    case "/password": {
      if (!isValidNewPassword(body.next ?? "")) return fail(400, "bad_input");
      if (account.hash !== body.current) return fail(403, "wrong_password");
      await store.changePassword(account, plain(body.next!), account.salt);
      return done();
    }
    case "/admin/log": {
      if (!await store.isAdmin(id)) return fail(403, "forbidden");
      const { action, name, before } = Object.fromEntries(url.searchParams);
      const entries = await store.adminLog({ action, name: name?.trim(), before: Number(before ?? 0), limit: LOG_PAGE + 1 });
      return ok({ entries: entries.slice(0, LOG_PAGE), hasMore: entries.length > LOG_PAGE } satisfies LogPage);
    }
    default: return fail(404, "not_found");
  }
}
