import type { ApiError } from "../api.ts";
import type { LOG_ACTIONS } from "../../shared/api.ts";
import { formats } from "./formats.ts";

const { num, money, date, count } = formats("ru-RU");

const errors: Record<ApiError["code"] | "empty_login" | "empty_current" | "bad_new" | "same_new" | "mismatch", string> = {
  bad_input: "Проверьте, что поля заполнены правильно.",
  wrong_login: "Ник или пароль не подходит.",
  wrong_password: "Текущий пароль не подходит.",
  too_many_attempts: "Слишком много попыток. Подождите 10 минут.",
  unauthorized: "Вы вышли из кабинета. Войдите снова.",
  forbidden: "Эта страница только для админов.",
  not_found: "Такой страницы нет.",
  server_error: "Не получилось загрузить данные. Попробуйте ещё раз через минуту.",
  offline: "Нет связи с сайтом. Проверьте интернет и попробуйте ещё раз.",
  empty_login: "Введите ник и пароль.",
  empty_current: "Введите текущий пароль.",
  bad_new: "От 8 до 64 символов: латинские буквы, цифры и знаки без пробелов.",
  same_new: "Новый пароль совпадает с текущим.",
  mismatch: "Пароли не совпадают.",
};

const actions: Record<(typeof LOG_ACTIONS)[number], string> = {
  kick: "Кик", ban: "Бан", goto: "ТП к игроку", get: "ТП к себе", health: "Здоровье",
  money: "Деньги", donate: "Монеты", item: "Предмет", faction: "Фракция",
};

export const ru = {
  num, money, date, errors, actions,
  language: "Язык",
  sections: "Разделы",
  nav: { profile: "Персонаж", couriers: "Курьеры", log: "Журнал", password: "Пароль" },
  logout: "Выйти",
  online: (players: number, max: number) => `В игре ${num(players)} из ${num(max)}`,
  serverOff: "Сервер выключен",
  loadingCabinet: "Загружаем кабинет…",
  retry: "Попробовать ещё раз",
  show: "Показать",
  hide: "Скрыть",
  factions: ["Гражданский", "LSPD", "Мафия", "EMS"],
  items: [
    ["Аптечка", "Здоровье до 100"],
    ["Бронежилет", "100 единиц брони"],
    ["Материалы", "Пригодятся для крафта"],
    ["Пицца", "Плюс 25 здоровья"],
    ["Отмычка", "Инструмент взломщика"],
  ],
  login: {
    page: "Вход",
    title: "Кабинет игрока",
    hint: "Войдите с тем же ником и паролем, что и в игре.",
    username: "Ник",
    password: "Пароль",
    submit: "Войти",
    busy: "Проверяем…",
    demo: "Посмотреть с демо-данными",
    noAccount: "Нет аккаунта? Он создаётся при первом входе на сервер.",
  },
  profile: {
    banned: "Аккаунт заблокирован",
    banReason: (reason: string, admin: string, time: number) => `Причина: ${reason}. Заблокировал ${admin}, ${date(time)}.`,
    rank: (rank: number) => `ранг ${rank}`,
    cash: "Наличные",
    donate: "Донат",
    coins: (n: number) => count(n, { one: "монета", few: "монеты", other: "монет" }),
    refresh: "Обновить",
    refreshing: "Обновляем…",
    refreshed: "Данные обновлены",
    inventory: "Инвентарь",
    things: (n: number) => count(n, { one: "предмет", few: "предмета", other: "предметов" }),
    pieces: (n: number) => `${num(n)} шт.`,
    none: "Нет",
    job: "Работа курьера",
    jobRank: (rank: number) => `Ранг ${rank}`,
    topRank: "Высший ранг",
    topRankPay: "Это высший ранг: платят на 40% больше.",
    progress: (done: number, step: number) => `${done} из ${step} доставок до следующего ранга`,
    nextRank: (left: number, rank: number, bonus: number) =>
      `Ещё ${count(left, { one: "доставка", few: "доставки", other: "доставок" })} до ранга ${rank}. С ним платят на ${bonus}% больше начального.`,
    delivered: "Доставлено",
    earned: "Заработано",
    place: "Место",
    noPlace: "Пока нет",
  },
  couriers: {
    title: "Лучшие курьеры",
    loading: "Загружаем список…",
    empty: "Пока никто ничего не доставил. Введите в игре /job и станьте первым.",
    place: "Место", player: "Игрок", faction: "Фракция", rank: "Ранг", done: "Доставок", earned: "Заработано",
    yourPlace: (place: number) => `Ваше место: ${num(place)}.`,
  },
  log: {
    title: "Журнал админов",
    search: "Ник админа или игрока",
    action: "Действие",
    all: "Все",
    loading: "Загружаем журнал…",
    nothing: "По этому фильтру ничего нет.",
    empty: "Админы пока ничего не делали.",
    time: "Когда", admin: "Админ", player: "Игрок", details: "Подробности",
    more: "Показать ещё",
    loadingMore: "Загружаем…",
  },
  password: {
    title: "Смена пароля",
    current: "Текущий пароль",
    next: "Новый пароль",
    repeat: "Новый пароль ещё раз",
    hint: "Минимум 8 символов, латиницей.",
    submit: "Сменить пароль",
    busy: "Меняем…",
    done: "Пароль изменён. Он уже действует и в игре, на других устройствах вы вышли из кабинета.",
  },
};

/** The Russian texts set the shape: a missing text in another language is a type error. */
export type Text = typeof ru;
export type ErrorKey = keyof Text["errors"];
