// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Player } from "../shared/api.ts";
import { App } from "../src/App.tsx";

const PLAYER: Player = {
  username: "Phantom", money: 48250, donate: 120, skin: 0, isAdmin: false, faction: { id: 1, rank: 4 },
  courier: { done: 27, earned: 24310, place: 2 }, items: [2, 1, 14, 3, 0], ban: null,
};

type Answer = [status: number, body: unknown];

function open(path: string, answers: Record<string, Answer | (() => Answer)>) {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const answer = answers[url.split("?")[0]!] ?? [200, { demo: false, game: null }];
    const [status, body] = typeof answer === "function" ? answer() : answer;
    return new Response(status === 204 ? null : JSON.stringify(body), { status });
  }));
  render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
}

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => localStorage.setItem("myrp_lang", "ru"));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

test("a wrong password shows a message, the right one opens the profile", async () => {
  let right = false;
  open("/", { "/api/me": [401, { error: "unauthorized" }], "/api/login": () => right ? [200, PLAYER] : [401, { error: "wrong_login" }] });
  await screen.findByRole("heading", { name: "Кабинет игрока" });
  click("Войти");
  expect(screen.getByRole("alert").textContent).toBe("Введите ник и пароль.");
  type("Ник", "Phantom");
  type("Пароль", "x");
  click("Войти");
  await screen.findByText("Ник или пароль не подходит.");
  right = true;
  click("Войти");
  await screen.findByRole("heading", { name: "Phantom" });
  expect(screen.getByText("$48 250")).toBeTruthy();
  expect(screen.getByText(/Ещё 3 доставки до ранга 4/)).toBeTruthy();
});

test("a player has no way to the log", async () => {
  open("/log", { "/api/me": [200, PLAYER] });
  await screen.findByRole("heading", { name: "Phantom" });
  expect(screen.queryByRole("link", { name: "Журнал" })).toBeNull();
});

test("a failed list can be loaded again", async () => {
  let broken = true;
  open("/couriers", { "/api/me": [200, PLAYER], "/api/couriers": () => broken ? [500, { error: "server_error" }] : [200, []] });
  await screen.findByText(/Не получилось загрузить/);
  broken = false;
  click("Попробовать ещё раз");
  await screen.findByText(/Пока никто ничего не доставил/);
});

test("an expired session returns to the login page", async () => {
  open("/couriers", { "/api/me": [200, PLAYER], "/api/couriers": [401, { error: "unauthorized" }] });
  await screen.findByRole("heading", { name: "Кабинет игрока" });
});

test("the password form checks the fields before sending", async () => {
  open("/password", { "/api/me": [200, PLAYER], "/api/password": [403, { error: "wrong_password" }] });
  await screen.findByRole("heading", { name: "Смена пароля" });
  type("Новый пароль", "пароль12");
  click("Сменить пароль");
  expect(screen.getByText("Введите текущий пароль.")).toBeTruthy();
  expect(screen.getByText(/латинские буквы, цифры/)).toBeTruthy();
  expect(screen.getByText("Пароли не совпадают.")).toBeTruthy();
  type("Текущий пароль", "old");
  type("Новый пароль", "New-pass1");
  type("Новый пароль ещё раз", "New-pass1");
  click("Сменить пароль");
  await screen.findByText("Текущий пароль не подходит.");
});

test("the language comes from the browser, changes everything on the screen and is remembered", async () => {
  localStorage.clear();
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["de-DE", "uk-UA", "en"]);
  open("/", { "/api/me": [401, { error: "unauthorized" }] });
  await screen.findByRole("heading", { name: "Кабінет гравця" });
  expect(document.documentElement.lang).toBe("uk");
  click("Увійти");
  expect(screen.getByRole("alert").textContent).toBe("Введіть нік і пароль.");
  fireEvent.change(screen.getByLabelText("Мова"), { target: { value: "en" } });
  expect(screen.getByRole("heading", { name: "Player account" })).toBeTruthy();
  expect(screen.getByRole("alert").textContent).toBe("Enter your name and password.");
  expect([document.title, document.documentElement.lang]).toEqual(["Log in | MyRP", "en"]);
  cleanup();
  open("/", { "/api/me": [401, { error: "unauthorized" }] });
  await screen.findByRole("heading", { name: "Player account" });
  vi.restoreAllMocks();
});
