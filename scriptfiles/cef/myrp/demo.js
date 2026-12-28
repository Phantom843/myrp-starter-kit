// Only for a normal browser: a pretend server, so the pages can be shown without the game.
// index.html#login, #register, #shop, #inventory, #job, #admin, #log
const state = { coins: 120, items: [2, 1, 14, 3, 0], selected: -1, order: null,
  players: "0:Phantom,1:Alex_Stone,2:Maria_Lopez,3:Viktor_Orlov,4:Sam_Carter" };

const ORDERS = [[1, 258, 503, 55], [6, 730, 1023, 103], [9, 1203, 1543, 150]];     // place, meters, pay, seconds

const pages = {
  login: () => showLogin("Phantom", true),
  register: () => showLogin("New_Player", false),
  shop: () => showShop(state.coins, 50000, 100, 50, 30, 40),
  inventory: () => showInventory(...state.items),
  job: () => showJob("0,2,14,12650," + ORDERS.join()),
  admin: () => showAdmin(state.players, state.selected),
  log: () => showLog("28.12 19:42|Phantom|money|Alex_Stone|$5000 -> $10000~28.12 19:40|Phantom|ban|Viktor_Orlov|speed hack~28.12 19:31|Maria_Lopez|item|Sam_Carter|Medkit x2~28.12 19:30|Maria_Lopez|goto|Sam_Carter|~28.12 19:12|Phantom|faction|Alex_Stone|LSPD, rank 3"),
};

function demo(name, a, b) {
  if (name === "ui:auth") return setTimeout(() => { location.hash = "shop"; toast(0, "You are logged in!"); }, 400);
  if (name === "ui:value") return toast(0, a === 1 ? "Ban: " + b : a === 4 ? "Health of Alex_Stone set to " + b + "." : "Money of Alex_Stone set to $" + b + ".");
  if (a === ACT.CLOSE || a === ACT.QUIT) return show("");
  if (a === ACT.LOG) return pages.log();
  if (a === ACT.BACK) return pages.admin();
  if (a === ACT.DROP) { show(""); showOrder(-1); return toast(1, "Order cancelled."); }
  if (a >= ACT.ORDER && a < ACT.PLAYER) {
    const [place, , pay, time] = ORDERS[a - ACT.ORDER];
    show("");
    showOrder(place, pay, time);
    return toast(0, "Order taken: x, $" + pay + ".");
  }
  if (a >= ACT.PLAYER) { state.selected = a - ACT.PLAYER; return pages.admin(); }
  if (a >= ACT.ADMIN) return toast(0, T.actions[a - ACT.ADMIN]);
  if (a >= ACT.USE) { state.items[a - ACT.USE]--; pages.inventory(); return toast(0, ["You used a Medkit", "You put on Armour", "", "You ate Pizza"][a - ACT.USE]); }
  state.coins -= [50, 30, 40][a - ACT.BUY];
  pages.shop();
  showHud(1, state.coins);
  toast(0, ["Money bought!", "Bought Desert Eagle!", "Bought VIP skin!"][a - ACT.BUY]);
}

document.body.style.background = "linear-gradient(160deg, #f0b45a, #a65a3c 55%, #33262f)";
const route = () => (pages[location.hash.slice(1)] || pages.login)();
addEventListener("hashchange", route);
showHud(1, state.coins);
route();
