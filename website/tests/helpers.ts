import type { AddressInfo } from "node:net";
import { createApp } from "../server/app.ts";
import type { Store } from "../server/store.ts";

/** Starts the real server on a free port and returns a small browser: it keeps the cookie like one. */
export async function startApp(store: Store) {
  const server = createApp({ store }).listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;

  function browser() {
    let cookie = "";
    async function send(path: string, body?: unknown, headers: Record<string, string> = {}) {
      const response = await fetch(base + path, {
        method: body === undefined ? "GET" : "POST",
        headers: { "Content-Type": "application/json", cookie, ...headers },
        body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
      });
      const set = response.headers.get("set-cookie");
      if (set) cookie = set.split(";")[0]!;
      const text = await response.text();
      return { status: response.status, data: text ? JSON.parse(text) : null, set, headers: response.headers };
    }
    const login = (username: string, password: string) => send("/login", { username, password });
    return { send, login };
  }
  return { browser, close: () => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }) };
}
