// Language of the interface: "ru" or "en"
const LANG = "ru";

const TEXT = {
  ru: {
    hello: "С возвращением,", welcome: "Создайте аккаунт для",
    password: "Пароль", newPassword: "Придумайте пароль", repeat: "Повторите пароль",
    login: "Войти", register: "Создать аккаунт", wait: "Проверяем…", quit: "Выйти из игры", goodbye: "Вы отключены. Чтобы попробовать снова, перезапустите игру.",
    show: "Показать", hide: "Скрыть",
    errEmpty: "Введите пароль.", errShort: "Нужно минимум 4 символа.",
    errRepeat: "Пароли не совпадают.", errLatin: "Только латинские буквы, цифры и знаки.",
    shop: "Донат-магазин", inventory: "Инвентарь", admin: "Админ-панель",
    buy: "Купить", noCoins: "Не хватает монет", use: "Использовать", none: "Нет в наличии", passive: "Не используется",
    search: "Поиск по нику или id", online: "Онлайн", notFound: "Никого не нашли.",
    target: "Выбран игрок", pick: "Выберите игрока слева", apply: "Применить",
    actions: ["Кикнуть", "Забанить", "Телепорт к нему", "Телепорт к себе", "Здоровье", "Деньги"],
    ask: { 1: "Причина бана (латиницей)", 4: "Здоровье, от 0 до 100", 5: "Новая сумма денег" },
    job: "Работа курьера", log: "Журнал админов", take: "Взять заказ", cancelOrder: "Отказаться от заказа", back: "К игрокам",
    rank: "Ранг", done: "Доставок", earned: "Заработано", tipFor: time => "Чаевые, если успеть за " + time, noTip: "без чаевых",
    onWay: "Везите посылку на отметку", logEmpty: "Пока никто ничего не делал.", meters: n => num(n) + " м",
    places: ["Camel's Toe", "Come-A-Lot", "Аэропорт", "Pilgrim", "Рокшор-Вест", "Вокзал Linden", "Старый Стрип", "Редсэндс-Ист", "Блэкфилд", "Уайтвуд", "Крик", "Спайнибед"],
    logActions: { kick: "Кик", ban: "Бан", goto: "ТП к игроку", get: "ТП к себе", health: "Здоровье", money: "Деньги", donate: "Монеты", item: "Предмет", faction: "Фракция" },
    factions: ["Гражданский", "LSPD", "Мафия", "EMS"],
    items: [
      ["Аптечка", "Восстанавливает здоровье до 100"], ["Бронежилет", "Даёт 100 единиц брони"],
      ["Материалы", "Пригодятся для крафта"], ["Пицца", "Добавляет 25 здоровья"], ["Отмычка", "Инструмент взломщика"],
    ],
    goods: (money, ammo) => [
      ["$" + num(money), "Сразу на руки персонажу"], ["Desert Eagle", "Пистолет и патроны: " + ammo], ["VIP-скин", "Сохраняется после выхода"],
    ],
    coins: n => num(n) + " " + plural(n, "монета", "монеты", "монет"),
    things: n => num(n) + " " + plural(n, "предмет", "предмета", "предметов"),
  },
  en: {
    hello: "Welcome back,", welcome: "Create an account for",
    password: "Password", newPassword: "Choose a password", repeat: "Repeat the password",
    login: "Log in", register: "Create account", wait: "Checking…", quit: "Quit the game", goodbye: "You are disconnected. Restart the game to try again.",
    show: "Show", hide: "Hide",
    errEmpty: "Enter your password.", errShort: "Use at least 4 characters.",
    errRepeat: "The passwords do not match.", errLatin: "Use English letters, digits and symbols only.",
    shop: "Donate shop", inventory: "Inventory", admin: "Admin panel",
    buy: "Buy", noCoins: "Not enough coins", use: "Use", none: "None left", passive: "Not usable",
    search: "Search by name or id", online: "Online", notFound: "Nobody found.",
    target: "Selected player", pick: "Pick a player on the left", apply: "Apply",
    actions: ["Kick", "Ban", "Go to", "Bring", "Health", "Money"],
    ask: { 1: "Reason for the ban", 4: "Health, from 0 to 100", 5: "New amount of money" },
    job: "Courier job", log: "Admin log", take: "Take order", cancelOrder: "Drop the order", back: "Players",
    rank: "Rank", done: "Deliveries", earned: "Earned", tipFor: time => "Tip if you make it in " + time, noTip: "no tip",
    onWay: "Drive the parcel to the marker", logEmpty: "Nothing here yet.", meters: n => num(n) + " m",
    places: ["The Camel's Toe", "Come-A-Lot", "LV Airport", "Pilgrim", "Rockshore West", "Linden Station", "Old Venturas Strip", "Redsands East", "Blackfield", "Whitewood Estates", "Creek", "Spinybed"],
    logActions: { kick: "Kick", ban: "Ban", goto: "Go to", get: "Bring", health: "Health", money: "Money", donate: "Coins", item: "Item", faction: "Faction" },
    factions: ["Civilian", "LSPD", "Mafia", "EMS"],
    items: [
      ["Medkit", "Restores health to 100"], ["Armour", "Gives 100 armour"],
      ["Materials", "Useful for crafting"], ["Pizza", "Adds 25 health"], ["Lockpick", "A burglar's tool"],
    ],
    goods: (money, ammo) => [
      ["$" + num(money), "Cash in hand right away"], ["Desert Eagle", "Pistol with " + ammo + " rounds"], ["VIP skin", "Kept after you leave"],
    ],
    coins: n => num(n) + (n === 1 ? " coin" : " coins"),
    things: n => num(n) + (n === 1 ? " item" : " items"),
  },
};

// The server sends messages in English. Here they are translated; unknown ones are shown as they are.
const MESSAGES = LANG !== "ru" ? [] : [
  [/^You are registered!$/, "Аккаунт создан. Добро пожаловать!"],
  [/^You are logged in!$/, "Вы вошли в игру"],
  [/^Wrong password, attempts left: (\d+)$/, "Неверный пароль. Осталось попыток: $1"],
  [/^Wrong password\. You have been kicked\.$/, "Три неверных пароля"],
  [/^Password too short.*$/, "Нужно минимум 4 символа"],
  [/^Password too long.*$/, "Не больше 64 символов"],
  [/^Log in first!$/, "Сначала войдите"],
  [/^Spawn first!$/, "Сначала появитесь в мире"],
  [/^Not enough donate coins!$/, "Не хватает монет"],
  [/^Money bought!$/, "Деньги куплены"],
  [/^Bought Desert Eagle!$/, "Desert Eagle куплен"],
  [/^Bought VIP skin!$/, "VIP-скин куплен"],
  [/^You don't have this item!$/, "У вас нет этого предмета"],
  [/^You used a Medkit.*$/, "Аптечка использована: 100 HP"],
  [/^You put on Armour.*$/, "Бронежилет надет: 100"],
  [/^You ate Pizza.*$/, "Пицца съедена: +25 HP"],
  [/^This item cannot be used directly\.$/, "Этот предмет нельзя использовать"],
  [/^No access!$/, "Нет доступа"],
  [/^Pick a player first!$/, "Сначала выберите игрока"],
  [/^This player has left!$/, "Игрок вышел"],
  [/^Player is not online or not logged in!$/, "Игрок не в сети"],
  [/^You cannot do that to yourself!$/, "Нельзя применить к себе"],
  [/^Both players must be spawned!$/, "Оба игрока должны быть в мире"],
  [/^You teleported to (.+)\.$/, "Вы телепортировались к $1"],
  [/^Health of (.+) set to (\d+)\.$/, "Здоровье $1: $2"],
  [/^Money of (.+) set to \$(\d+)\.$/, "Деньги $1: $$$2"],
  [/^Donate coins given!$/, "Монеты выданы"],
  [/^You received donate coins!.*$/, "Вы получили монеты. Откройте /shop"],
  [/^Item given!$/, "Предмет выдан"],
  [/^Your faction has been changed!$/, "Ваша фракция изменена"],
  [/^You are not in a faction!$/, "Вы не состоите во фракции"],
  [/^The courier office is marked.*$/, "Офис курьеров отмечен на карте"],
  [/^Come back to the courier office!$/, "Вернитесь в офис курьеров"],
  [/^All vans are blocked.*$/, "Парковка занята, попробуйте через минуту"],
  [/^Order taken: .+, \$(\d+)\.$/, "Заказ взят: $$$1"],
  [/^Order cancelled\.$/, "Заказ отменён"],
  [/^Bring the parcel in the work van!$/, "Привезите посылку на рабочем фургоне"],
  [/^Too fast: .*$/, "Слишком быстро: доставка не оплачена"],
  [/^Delivered: \+\$(\d+) and a \$(\d+) tip\.$/, "Доставлено: +$$$1 и чаевые $$$2"],
  [/^Delivered: \+\$(\d+)\.$/, "Доставлено: +$$$1"],
  [/^Out of time: .*$/, "Время вышло, заказ отменён"],
  [/^The work van was taken back\.$/, "Рабочий фургон забрали"],
  [/^The van is destroyed.*$/, "Фургон уничтожен, заказ отменён"],
  [/^Usage: (.+)$/, "Формат: $1"],
];

function num(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, LANG === "ru" ? "\u00a0" : ","); }
function plural(n, one, few, many) {
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return one;
  return a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
}
function translate(text) {
  for (const [from, to] of MESSAGES) if (from.test(text)) return text.replace(from, to);
  return text;
}
