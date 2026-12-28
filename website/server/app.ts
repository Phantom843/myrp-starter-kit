import express from "express";
import type { NextFunction, Request, Response } from "express";
import { existsSync } from "node:fs";
import path from "node:path";
import { isValidNewPassword, LOG_ACTIONS, PASSWORD_MAX } from "../shared/api.ts";
import type { ErrorCode, LogPage, Status } from "../shared/api.ts";
import { Limiter } from "./limiter.ts";
import { checkPassword, hashPassword, makeSalt } from "./password.ts";
import { Sessions, SESSION_TTL } from "./sessions.ts";
import type { Store } from "./store.ts";

const COOKIE = "myrp_session";
const LOG_PAGE = 20;
const TOP_COURIERS = 10;
const TEN_MINUTES = 10 * 60 * 1000;

interface Options {
  store: Store;
  demo?: boolean;
  game?: () => Promise<Status["game"]>;
  secureCookie?: boolean;
  trustProxy?: boolean;
  /** The built pages; without them only the API works. */
  dist?: string;
}

class HttpError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  constructor(status: number, code: ErrorCode) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

export function createApp({ store, demo = false, game = async () => null, secureCookie = false, trustProxy = false, dist }: Options) {
  const app = express();
  const sessions = new Sessions();
  const attemptsByName = new Limiter(5, TEN_MINUTES);   // one address, one account
  const attemptsByIp = new Limiter(30, TEN_MINUTES);    // one address, many accounts

  app.disable("x-powered-by");
  if (trustProxy) app.set("trust proxy", 1);

  app.use((_req, res, next) => {
    res.set({
      "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    });
    next();
  });

  const cookieOptions = { httpOnly: true, sameSite: "strict", secure: secureCookie, path: "/" } as const;

  function readToken(req: Request) {
    const pair = req.headers.cookie?.split(";").map(part => part.trim()).find(part => part.startsWith(COOKIE + "="));
    return pair?.slice(COOKIE.length + 1);
  }

  function startSession(res: Response, userId: number) {
    res.cookie(COOKIE, sessions.create(userId), { ...cookieOptions, maxAge: SESSION_TTL });
  }

  function requireUser(req: Request) {
    const id = sessions.userId(readToken(req));
    if (id === null) throw new HttpError(401, "unauthorized");
    return id;
  }

  /** Checks a password and counts the attempt. Every place that accepts a password must use it. */
  async function verify(req: Request, name: string, password: string, load: () => ReturnType<Store["accountByName"]>, wrong: ErrorCode) {
    const ip = req.ip ?? "";
    const nameKey = `${ip} ${name.toLowerCase()}`;
    if (!attemptsByName.take(nameKey) || !attemptsByIp.take(ip)) throw new HttpError(429, "too_many_attempts");
    const account = await load();
    // The same answer for a wrong name and a wrong password, so names cannot be checked here.
    if (!account || !checkPassword(password, account.hash, account.salt)) throw new HttpError(wrong === "wrong_login" ? 401 : 403, wrong);
    attemptsByName.clear(nameKey);
    attemptsByIp.giveBack(ip);
    return account;
  }

  const api = express.Router();
  api.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    // A form on another site must not be able to act for the player.
    const { origin, host } = req.headers;
    if (req.method !== "GET" && origin && !sameHost(origin, host)) throw new HttpError(403, "forbidden");
    next();
  });
  api.use(express.json({ limit: "2kb" }));

  api.get("/status", async (_req, res) => {
    const status: Status = { demo, game: await game() };
    res.json(status);
  });

  api.post("/login", async (req, res) => {
    const username = text(req.body?.username, 24).trim();
    const password = text(req.body?.password, PASSWORD_MAX);
    if (!username || !password) throw new HttpError(400, "bad_input");
    const account = await verify(req, username, password, () => store.accountByName(username), "wrong_login");
    sessions.remove(readToken(req));
    startSession(res, account.id);
    res.json(await store.player(account.id));
  });

  api.post("/logout", (req, res) => {
    sessions.remove(readToken(req));
    res.clearCookie(COOKIE, cookieOptions).status(204).end();
  });

  api.get("/me", async (req, res) => {
    const player = await store.player(requireUser(req));
    if (!player) throw new HttpError(401, "unauthorized");
    res.json(player);
  });

  api.post("/password", async (req, res) => {
    const id = requireUser(req);
    const current = text(req.body?.current, PASSWORD_MAX);
    const next = text(req.body?.next, PASSWORD_MAX);
    if (!current || !isValidNewPassword(next)) throw new HttpError(400, "bad_input");
    const account = await verify(req, `#${id}`, current, () => store.accountById(id), "wrong_password");
    const salt = makeSalt();
    if (!await store.changePassword(account, hashPassword(next, salt), salt)) throw new HttpError(403, "wrong_password");
    sessions.removeUser(id);    // whoever knew the old password is logged out everywhere
    startSession(res, id);
    res.status(204).end();
  });

  api.get("/couriers", async (req, res) => {
    requireUser(req);
    res.json(await store.topCouriers(TOP_COURIERS));
  });

  api.get("/admin/log", async (req, res) => {
    // Read from the database every time: rights taken away in the game are gone here at once.
    if (!await store.isAdmin(requireUser(req))) throw new HttpError(403, "forbidden");
    const action = text(req.query.action, 16);
    const before = Number(text(req.query.before, 12) || 0);
    if (action && !LOG_ACTIONS.some(known => known === action)) throw new HttpError(400, "bad_input");
    if (!Number.isSafeInteger(before) || before < 0) throw new HttpError(400, "bad_input");
    const entries = await store.adminLog({ action, before, name: text(req.query.name, 24).trim(), limit: LOG_PAGE + 1 });
    const page: LogPage = { entries: entries.slice(0, LOG_PAGE), hasMore: entries.length > LOG_PAGE };
    res.json(page);
  });

  api.use(() => { throw new HttpError(404, "not_found"); });
  app.use("/api", api);

  if (dist && existsSync(dist)) {
    app.use("/assets", express.static(path.join(dist, "assets"), { immutable: true, maxAge: "1y", fallthrough: false }));
    app.use(express.static(dist));
    app.get("/{*page}", (_req, res) => { res.sendFile(path.join(dist, "index.html")); });
  }

  app.use((error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(error);
    if (error instanceof HttpError) return void res.status(error.status).json({ error: error.code });
    const status = (error as { status?: number }).status;
    if (status && status >= 400 && status < 500) return void res.status(status).json({ error: status === 404 ? "not_found" : "bad_input" });
    console.error(error);
    res.status(500).json({ error: "server_error" });
  });

  return app;
}

/** A missing value is an empty string; a wrong type or a too long text is an error. */
function text(value: unknown, max: number) {
  if (value === undefined) return "";
  if (typeof value !== "string" || value.length > max) throw new HttpError(400, "bad_input");
  return value;
}

function sameHost(origin: string, host: string | undefined) {
  return URL.canParse(origin) && new URL(origin).host === host;
}
