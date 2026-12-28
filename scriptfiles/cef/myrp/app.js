// Draws what the server sends and reports clicks. The server checks every one of them.
const T = TEXT[LANG];
const $ = id => document.getElementById(id);

// Same numbers as in gamemodes/myrp/config.pwn
const ACT = { CLOSE: 1, QUIT: 3, LOG: 6, BACK: 7, DROP: 8, BUY: 100, USE: 200, ADMIN: 300, ORDER: 400, PLAYER: 1000 };
const NEEDS_VALUE = [1, 4, 5];              // ban, health, money
// One 24x24 icon for every admin action, in the order of T.actions
const ICONS = [
  "M14 4H5v16h9M10 12h11M17 8l4 4-4 4",
  "M12 3a9 9 0 100 18 9 9 0 000-18zM5.8 5.8l12.4 12.4",
  "M12 21s7-6.2 7-11.5a7 7 0 10-14 0C5 14.8 12 21 12 21zM12 7v5M9.5 9.5h5",
  "M12 3v11M7.5 9.5L12 14l4.5-4.5M4 16v4h16v-4",
  "M12 20S4 15 4 9.2A4.2 4.2 0 0112 7a4.2 4.2 0 018 2.2C20 15 12 20 12 20z",
  "M3 6h18v12H3zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5M6 9v0M18 15v0",
];
// Notifications about an item show its picture. The texts are the server's, in English.
const TOAST_PICS = [[/Medkit/, "medkit"], [/Armour/, "armour"], [/Pizza/, "pizza"], [/Desert Eagle/, "deagle"], [/VIP skin/, "skin"], [/^Money/, "money"], [/^Order taken/, "parcel2"], [/^Delivered/, "money"]];
const FACTION_COLORS = ["#93a0b1", "#4d8dff", "#ef5560", "#ff8f5a"];

const inGame = !!window.cef;
const send = (name, ...args) => inGame ? cef.emit(name, ...args) : demo(name, ...args);
const click = action => send("ui:click", action);

let open = "";                              // window on screen: login, shop, inventory, job, admin, log
let hasAccount = false;
let admin = { players: [], selected: -1, action: -1, search: "" };

// Builds an element. Text goes in as text, never as HTML.
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function icon(path) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.append(document.createElementNS("http://www.w3.org/2000/svg", "path"));
  svg.firstChild.setAttribute("d", path);
  return svg;
}

function picture(name) {
  const image = el("img");
  image.src = "img/" + name + ".png";
  image.alt = "";
  return image;
}

function show(name) {
  open = name;
  $("login").hidden = name !== "login";
  $("stage").hidden = !name || name === "login";
}

function openPanel(name, note) {
  show(name);
  $("title").textContent = T[name];
  $("note").textContent = note;
  $("body").className = ["shop", "inventory"].includes(name) ? "cards " + name : name;
}

/* ---------- Login ---------- */
function showLogin(name, account) {
  const again = open === "login" && hasAccount === account;
  hasAccount = account;
  show("login");
  busy(false);
  if (again) return;
  $("login-hello").textContent = account ? T.hello : T.welcome;
  $("login-name").textContent = name;
  $("login-name").style.fontSize = Math.min(4, 52 / name.length) + "rem";   // long names stay on one line
  $("password").value = $("repeat").value = "";
  document.querySelector('[data-t="password"]').textContent = account ? T.password : T.newPassword;
  $("repeat-field").hidden = account;
  $("login-error").textContent = "";
  $("password").focus();
}

function busy(on) {
  $("login-submit").disabled = on;
  $("login-submit").textContent = on ? T.wait : hasAccount ? T.login : T.register;
}

function loginError(text) {
  busy(false);
  $("login-error").textContent = text;
  $("login-form").classList.remove("shake");
  void $("login-form").offsetWidth;         // restart the animation
  $("login-form").classList.add("shake");
  $("password").select();
}

$("login-form").addEventListener("submit", e => {
  e.preventDefault();
  if ($("login-submit").disabled) return;
  const password = $("password").value;
  if (!password) return loginError(T.errEmpty);
  if (!hasAccount) {
    if (password.length < 4) return loginError(T.errShort);
    // Other letters depend on the Windows language of the server and could be lost.
    if (/[^\x20-\x7e]/.test(password)) return loginError(T.errLatin);
    if (password !== $("repeat").value) return loginError(T.errRepeat);
  }
  $("login-error").textContent = "";
  busy(true);
  send("ui:auth", password);
  setTimeout(() => open === "login" && busy(false), 5000);
});

// Kicked: only the reason stays on the screen.
function showGoodbye(text) {
  $("login").classList.add("over");
  $("login-hello").textContent = T.goodbye;
  $("login-name").textContent = translate(text);
  $("login-name").style.fontSize = "";
}

$("eye").addEventListener("click", () => {
  const hidden = $("password").type === "password";
  $("password").type = $("repeat").type = hidden ? "text" : "password";
  $("eye").textContent = hidden ? T.hide : T.show;
  $("password").focus();
});
$("quit").addEventListener("click", () => click(ACT.QUIT));

/* ---------- Shop and inventory ---------- */
function card({ img, title, text, price, count, tag, label, active, missing, action }) {
  const node = el("article", "card " + (active ? "on" : "off") + (missing ? " missing" : ""));
  const pic = el("div", "card-pic");
  pic.append(picture(img));
  if (count !== undefined) pic.append(el("span", "count", "×" + num(count)));
  if (tag) pic.append(el("span", "count", tag));
  node.append(pic, el("h3", "", title), el("p", "", text));
  if (price) node.append(el("div", "price", price));
  const button = el("button", "btn btn-main", label);
  button.disabled = !active;
  button.addEventListener("click", () => click(action));
  node.append(button);
  return node;
}

function showShop(coins, money, ammo, ...prices) {
  openPanel("shop", T.coins(coins));
  const pics = ["money", "deagle", "skin"];
  $("body").replaceChildren(...T.goods(money, ammo).map(([title, text], i) => card({
    img: pics[i], title, text, price: T.coins(prices[i]),
    label: coins >= prices[i] ? T.buy : T.noCoins, active: coins >= prices[i], missing: coins < prices[i], action: ACT.BUY + i,
  })));
}

function showInventory(...amounts) {
  openPanel("inventory", T.things(amounts.reduce((a, b) => a + b, 0)));
  const pics = ["medkit", "armour", "materials", "pizza", "lockpick"], usable = [true, true, false, true, false];
  $("body").replaceChildren(...T.items.map(([title, text], i) => card({
    img: pics[i], title, text, count: amounts[i],
    label: !amounts[i] ? T.none : usable[i] ? T.use : T.passive,
    active: usable[i] && amounts[i] > 0, missing: !amounts[i], action: ACT.USE + i,
  })));
}

/* ---------- Courier job ---------- */
const clock = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
const cash = n => "$" + num(n);

// "active,rank,done,earned" and then "place,meters,pay,seconds" for every order
function showJob(data) {
  const [active, rank, done, earned, ...rest] = data.split(",").map(Number), orders = [];
  while (rest.length) orders.push(rest.splice(0, 4));
  openPanel("job", T.rank + " " + rank);
  const stats = el("div", "stats"), cards = el("div", "cards");
  for (const [name, value] of [[T.done, num(done)], [T.earned, cash(earned)]]) {
    const stat = el("span");
    stat.append(name + " ", el("b", "", value));
    stats.append(stat);
  }
  if (active) {
    const [place, meters, pay, left] = orders[0], box = el("div", "current"), info = el("div"), drop = el("button", "btn btn-danger", T.cancelOrder);
    info.append(el("p", "", T.onWay), el("h3", "", T.places[place]), el("div", "price", cash(pay)), el("p", "", T.meters(meters) + ". " + (left ? T.tipFor(clock(left)) : T.noTip)), drop);
    drop.addEventListener("click", () => click(ACT.DROP));
    box.append(picture("parcel2"), info);
    return $("body").replaceChildren(stats, box);
  }
  cards.append(...orders.map(([place, meters, pay, time], i) => card({
    img: "parcel" + (i + 1), tag: T.meters(meters), title: T.places[place], text: T.tipFor(clock(time)), price: cash(pay),
    label: T.take, active: true, action: ACT.ORDER + i,
  })));
  $("body").replaceChildren(stats, cards);
}

// The line above the HUD. The server counts the time too, this one is only for the eyes.
let orderTimer = 0;
function showOrder(place, pay, seconds) {
  clearInterval(orderTimer);
  $("order").hidden = place < 0;
  if (place < 0) return;
  $("order-place").textContent = T.places[place];
  $("order-pay").textContent = cash(pay);
  const end = Date.now() + seconds * 1000;
  const tick = () => {
    const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    $("order-time").textContent = left ? clock(left) : T.noTip;
    $("order").classList.toggle("late", !left);
    if (!left) clearInterval(orderTimer);
  };
  orderTimer = setInterval(tick, 500);
  tick();
}

/* ---------- Admin panel ---------- */
function showAdmin(list, selected) {
  if (open !== "admin") admin = { players: [], selected: -1, action: -1, search: "" };
  const fresh = open !== "admin";
  admin.players = list ? list.split(",").map(row => {
    const at = row.indexOf(":");
    return { id: Number(row.slice(0, at)), name: row.slice(at + 1) };
  }) : [];
  openPanel("admin", T.online + ": " + admin.players.length);
  if (fresh) buildAdmin();
  if (fresh || admin.selected !== selected) {   // keep a half-typed reason when the list updates
    admin.selected = selected;
    admin.action = -1;
    drawTarget();
  }
  drawPlayers();
}

function buildAdmin() {
  const left = el("div", "admin-left"), right = el("div", "admin-right"), row = el("div", "field-row"), search = el("input");
  search.placeholder = T.search;
  search.spellcheck = false;
  search.addEventListener("input", () => { admin.search = search.value.trim().toLowerCase(); drawPlayers(); });
  row.append(search);
  const players = el("div", "players");
  players.id = "players";
  right.id = "target";
  const log = el("button", "btn btn-quiet", T.log);
  log.addEventListener("click", () => click(ACT.LOG));
  left.append(row, players, log);
  $("body").replaceChildren(left, right);
}

function drawPlayers() {
  const found = admin.players.filter(p => !admin.search || p.name.toLowerCase().includes(admin.search) || String(p.id) === admin.search);
  const top = $("players").scrollTop;
  $("players").replaceChildren(...found.map(p => {
    const row = el("button", "player" + (p.id === admin.selected ? " on" : ""));
    row.append(el("small", "", p.id), el("span", "", p.name));
    row.addEventListener("click", () => click(ACT.PLAYER + p.id));
    return row;
  }));
  if (!found.length) $("players").append(el("p", "empty", T.notFound));
  $("players").scrollTop = top;
}

function drawTarget() {
  const player = admin.players.find(p => p.id === admin.selected);
  const box = el("div", "target"), actions = el("div", "actions");
  if (player) box.append(el("span", "", T.target), el("b", "", player.name));
  else box.append(el("span", "", T.pick));
  T.actions.forEach((label, i) => {
    const button = el("button", "btn " + (i < 2 ? "btn-danger" : "btn-quiet") + (admin.action === i ? " picked" : ""), label);
    button.prepend(icon(ICONS[i]));
    button.disabled = !player;
    button.addEventListener("click", () => {
      if (!NEEDS_VALUE.includes(i)) return click(ACT.ADMIN + i);
      admin.action = i;
      drawTarget();
    });
    actions.append(button);
  });
  $("target").replaceChildren(box, actions);
  if (player && admin.action >= 0) $("target").append(valueForm(admin.action));
  $("target").querySelector("input")?.focus();
}

function valueForm(action) {
  const form = el("form", "value-form"), label = el("label", "field"), row = el("span", "field-row"), input = el("input");
  const number = action !== 1;
  input.maxLength = number ? 9 : 60;
  input.addEventListener("input", () => {
    input.value = number ? input.value.replace(/\D/g, "") : input.value.replace(/[^\x20-\x7e]/g, "");
  });
  row.append(input);
  label.append(el("span", "", T.ask[action]), row);
  form.append(label, el("button", "btn " + (number ? "btn-main" : "btn-danger"), T.apply));
  form.addEventListener("submit", e => {
    e.preventDefault();
    const value = input.value.trim();
    if (!value || (action === 4 && Number(value) > 100)) return input.focus();
    send("ui:value", action, value);
    admin.action = -1;
    drawTarget();
  });
  return form;
}

// "date|admin|action|target|details", rows are separated by "~"
function showLog(data) {
  const rows = data ? data.split("~").map(row => row.split("|")) : [], list = el("div", "log-rows"), back = el("button", "btn btn-quiet", T.back);
  openPanel("log", num(rows.length));
  list.append(...rows.map(([date, who, action, target, details]) => {
    const row = el("div", "log-row");
    row.append(el("small", "", date), el("b", "", who), el("i", ["kick", "ban"].includes(action) ? "bad" : "", T.logActions[action] || action), el("b", "", target), el("span", "", details));
    return row;
  }));
  if (!rows.length) list.append(el("p", "empty", T.logEmpty));
  back.addEventListener("click", () => click(ACT.BACK));
  $("body").replaceChildren(list, back);
}

/* ---------- Notifications and HUD ---------- */
function toast(type, text) {
  const pic = type === 0 && TOAST_PICS.find(([pattern]) => pattern.test(text));
  text = translate(text);
  if (open === "login" && type === 1) return loginError(text);
  const node = el("div", "toast t" + type);
  if (pic) node.append(picture(pic[1]));
  node.append(el("span", "", text));
  $("toasts").append(node);
  while ($("toasts").children.length > 3) $("toasts").firstChild.remove();
  setTimeout(() => node.classList.add("bye"), 3500);
  setTimeout(() => node.remove(), 3800);
}

function showHud(faction, coins) {
  $("hud").hidden = false;
  $("hud-faction").textContent = T.factions[faction];
  $("hud-dot").style.background = FACTION_COLORS[faction];
  $("hud-coins").textContent = num(coins);
}

/* ---------- Start ---------- */
document.documentElement.lang = LANG;
document.querySelectorAll("[data-t]").forEach(node => { node.textContent = T[node.dataset.t]; });
$("eye").textContent = T.show;

const closePanel = () => { if (open && open !== "login") click(ACT.CLOSE); };
$("close").addEventListener("click", closePanel);
document.addEventListener("keydown", e => { if (e.key === "Escape") closePanel(); });

if (inGame) {
  cef.on("ui:login", showLogin);
  cef.on("ui:shop", showShop);
  cef.on("ui:inventory", showInventory);
  cef.on("ui:admin", showAdmin);
  cef.on("ui:job", showJob);
  cef.on("ui:log", showLog);
  cef.on("ui:order", showOrder);
  cef.on("ui:close", () => { show(""); document.activeElement?.blur(); });
  cef.on("ui:goodbye", showGoodbye);
  cef.on("ui:toast", toast);
  cef.on("ui:hud", showHud);
  cef.on("cef:escape_menu", closePanel);    // ESC, while the server keeps the GTA menu closed
  cef.emit("ui:ready");
} else {
  document.head.append(Object.assign(el("script"), { src: "demo.js" }));   // opened in a normal browser
}
