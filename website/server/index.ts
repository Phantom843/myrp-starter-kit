import path from "node:path";
import { createApp } from "./app.ts";
import { config } from "./config.ts";
import { DEMO_PASSWORD, DemoStore } from "./demoStore.ts";
import { cached, queryGame } from "./gameServer.ts";
import { MySqlStore } from "./mysqlStore.ts";
import { hashPassword } from "./password.ts";

const app = createApp({
  store: config.demo ? new DemoStore(hashPassword) : new MySqlStore(config.db),
  demo: config.demo,
  game: config.demo
    ? async () => ({ players: 5, maxPlayers: 50 })
    : cached(() => queryGame(config.game.host, config.game.port).catch(() => null), 10_000),
  secureCookie: config.secureCookie,
  trustProxy: config.trustProxy,
  dist: path.join(import.meta.dirname, "../dist"),
});

app.listen(config.port, config.host, error => {
  if (error) throw error;
  console.log(`MyRP cabinet: http://${config.host}:${config.port}`);
  if (config.demo) console.log(`Demo data. Log in as Phantom / ${DEMO_PASSWORD}`);
});
