import { existsSync } from "node:fs";

if (existsSync(".env")) process.loadEnvFile(".env");
const env = process.env;

function port(name: string, fallback: number) {
  const value = Number(env[name] ?? fallback);
  if (!Number.isInteger(value) || value < 1 || value > 65535) throw new Error(`${name} must be a port number`);
  return value;
}

export const config = {
  demo: process.argv.includes("--demo"),
  // 127.0.0.1 keeps the site on this computer. Put a reverse proxy with HTTPS in front to publish it.
  host: env.HOST ?? "127.0.0.1",
  port: port("PORT", 3200),
  secureCookie: env.SECURE_COOKIE === "1",
  trustProxy: env.TRUST_PROXY === "1",
  db: {
    host: env.DB_HOST ?? "127.0.0.1",
    port: port("DB_PORT", 3306),
    user: env.DB_USER ?? "root",
    password: env.DB_PASSWORD ?? "",
    database: env.DB_NAME ?? "samp_db",
  },
  game: { host: env.GAME_HOST ?? "127.0.0.1", port: port("GAME_PORT", 7778) },
};
