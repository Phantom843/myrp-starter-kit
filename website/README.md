# MyRP player account

[Русская версия](README.ru.md)

**[Live demo](https://phantom843.github.io/myrp-starter-kit/)**: made-up players, and the data stays in your browser tab.

The website of the MyRP game server. Players log in with the name and password they use in the game and see their character.

![Character](docs/en/profile.jpg)

| Login | Couriers | Admin log | Phone |
|---|---|---|---|
| ![Login](docs/en/login.jpg) | ![Couriers](docs/en/couriers.jpg) | ![Admin log](docs/en/log.jpg) | ![Phone](docs/en/mobile.jpg) |

**Built with** React 19, TypeScript, React Router, Vite, Node.js, Express 5, MySQL and Vitest.

## Try it without the game and the database
You need Node.js 22.18 or newer.
```
npm install
npm run demo
```
Open http://127.0.0.1:3200 and press "Look around with demo data". The players are made up, and changes are lost after a restart.

## What it does
- Character: money, coins, faction, inventory, courier job, ban reason
- Top ten couriers and the player's own place
- Password change that works in the game at once
- Admin log with search, a filter and paging, for admins only
- Number of players on the game server right now
- English, Ukrainian and Russian: the language comes from the browser, and a choice is remembered
- Works on a phone

## Run it with the server's database
1. Run `../database.sql` if you have not done it yet.
2. Copy `.env.example` to `.env`. A separate MySQL user for the site is safer: see `db-user.sql`.
3. Build and start:
   ```
   npm install
   npm run build
   npm start
   ```

The site answers only on this computer. To let players in from the internet, put nginx or another proxy with HTTPS in front of it and set `SECURE_COOKIE=1` and `TRUST_PROXY=1`.

Money and items are shown as the game server last saved them. Ban reasons and log details are shown as the game wrote them, without translation.

## Development
| Command | What it does |
|---|---|
| `npm run dev:demo` | API with demo data (`npm run dev:api` uses the database) |
| `npm run dev` | pages with instant updates; the API must run in another terminal |
| `npm test` | tests |
| `npm run build` | type check and build into `dist` |
| `npm run build:pages` | the live demo for GitHub Pages: only files, `src/demoServer.ts` answers instead of the server |

The database tests run only when `TEST_DB_PORT` names a MariaDB for tests. They create and drop the database `myrp_test` and the user `myrp_web`, so never point them at a real server.

| Folder | What is there |
|---|---|
| `shared/api.ts` | types and rules used by both the server and the pages |
| `server/app.ts` | every API address and the checks of rights |
| `server/mysqlStore.ts`, `demoStore.ts` | data from MySQL and demo data |
| `src/pages/` | pages |
| `src/lang/` | texts; a missing translation stops the build |

## Security
- Passwords are checked the way the game does it: SHA-256 with a salt. Old MD5 accounts can log in too.
- Five wrong passwords for one name from one address, then a pause of 10 minutes.
- The session cookie is hidden from scripts. A password change ends the sessions on other devices.
- Admin rights are read from the database on every request.
- Requests from other sites are refused, and SQL values are always sent apart from the query.
- The user from `db-user.sql` cannot change money, items or rights.

Sessions are kept in memory, so everyone logs in again after a restart.
