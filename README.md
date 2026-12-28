# MyRP Starter Kit

[Русская версия](README.ru.md)

A roleplay game mode for San Andreas Multiplayer (SA-MP 0.3.7) and a website where players see their account. The game and the site share one MySQL database.

![Player account on the website](website/docs/en/profile.jpg)

| Part | Built with | Where |
|---|---|---|
| Game server | Pawn, MySQL | [`gamemodes/`](gamemodes) |
| In-game interface | HTML, CSS, JavaScript through [omp-cef](https://github.com/aurora-mp/omp-cef) | [`scriptfiles/cef/myrp/`](scriptfiles/cef/myrp) |
| Website | React 19, TypeScript, Node.js, Express 5 | [`website/`](website) |
| Database | MySQL / MariaDB | [`database.sql`](database.sql) |

**[Open the live demo of the website](https://phantom843.github.io/myrp-starter-kit/)** and press "Look around with demo data".

## Run the website on your computer
No game and no database needed, only Node.js 22.18 or newer:
```
cd website
npm install
npm run demo
```
Open http://127.0.0.1:3200 and press "Look around with demo data". More in [website/README.md](website/README.md).

## In-game interface
| Shop | Inventory | Courier job |
|---|---|---|
| ![Shop](screenshots/en/shop.jpg) | ![Inventory](screenshots/en/inventory.jpg) | ![Courier job](screenshots/en/job.jpg) |

| Admin panel | Admin log | Login |
|---|---|---|
| ![Admin panel](screenshots/en/admin.jpg) | ![Admin log](screenshots/en/log.jpg) | ![Login](screenshots/en/login.jpg) |

These are the pages opened in a browser with sample data. This is how they look inside the game, in Russian and with an earlier set of item pictures:

| Login | Admin panel |
|---|---|
| ![Login in the game](screenshots/login.jpg) | ![Admin panel in the game](screenshots/admin.jpg) |

## What the game mode does
- Registration and login, bans, factions with their own chat, inventory, donate shop
- Courier job: a choice of three orders, a work van, pay by distance, a tip for speed, five ranks
- Admin panel with search, and a log of every admin action
- Interface in English and Russian; players without the CEF client get the same windows drawn with TextDraws

## Decisions worth a look
- **Passwords** are SHA-256 with a salt for every account. Old MD5 accounts are upgraded when their owner logs in ([`login.pwn`](gamemodes/myrp/login.pwn)).
- **Money** is counted by the server. The client can report spending but not income, so a money cheat is not saved ([`spawn.pwn`](gamemodes/myrp/spawn.pwn)).
- **Clicks from the pages** are checked again on the server: rights, prices, and whether that window is open at all ([`cef.pwn`](gamemodes/myrp/cef.pwn)).
- **Teleport cheats** do not pay: a delivery faster than any van is refused ([`job.pwn`](gamemodes/myrp/job.pwn)).
- **The website** has its own database user that can change a password but not money ([`db-user.sql`](website/db-user.sql)).

## Commands
| Command | Who | What it does |
|---|---|---|
| `/inv`, `/shop` | everyone | inventory, donate shop |
| `/job` | everyone | courier job; the office is marked on the map |
| `/f [text]` | factions | faction chat |
| `/adm`, `/alog` | admin | admin panel, log of admin actions |
| `/kick [id]`, `/ban [id] [reason]` | admin | kick, ban |
| `/goto [id]`, `/get [id]` | admin | teleport to a player, bring a player |
| `/sethealth [id] [0-100]`, `/setmoney [id] [sum]` | admin | health, money |
| `/givedonate [id] [amount]`, `/giveitem [id] [0-4] [amount]` | admin | donate coins, items |
| `/setfaction [id] [0-3] [rank]` | admin | faction, 0 removes |

## Run the game server
SA-MP and the plugins are not in this repository.

1. Get the SA-MP 0.3.7 server for Windows, the [MySQL plugin](https://github.com/pBlueG/SA-MP-MySQL) R41-4 and omp-cef 1.4.2. Put `mysql.dll` and `cef.dll` in `plugins/`, `libmariadb.dll` and `log-core.dll` where the MySQL plugin's instructions say, and `a_mysql.inc` and `cef.inc` in `pawno/include/`.
2. Copy the files of this repository into the server folder.
3. Run `database.sql` in phpMyAdmin. Run it again after an update: the data is kept.
4. Set the database access in `gamemodes/myrp/config.pwn` and compile `gamemodes/new.pwn` in Pawno.
5. Add to `server.cfg` and start `samp-server.exe`:
   ```ini
   port 7778
   gamemode0 new 1
   plugins mysql cef
   cef_master_resource_key YOUR_16_CHARACTERS
   cef_resources_loader_mode none
   ```

To see the HTML interface a player needs the omp-cef 1.4.2 client in the GTA folder: `cef.asi` and the `cef` folder, loaded by an ASI Loader. Players from the internet need UDP ports 7778 and 7780 open on the server. The interface language is `LANG` in `scriptfiles/cef/myrp/lang.js`.

To make yourself an admin, leave the game and run:
```sql
UPDATE users SET admin = 1 WHERE username = 'YOUR_NAME';
```

## Known limits
- SHA-256 is fast to compute, so a weak password from a stolen database can still be guessed. A big public server should use bcrypt.
- Text from the HTML pages is converted to the code page of Windows, so passwords and ban reasons should use Latin letters.

## Credits
[omp-cef](https://github.com/aurora-mp/omp-cef), MIT license.
