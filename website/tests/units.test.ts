import { expect, test } from "vitest";
import { Limiter } from "../server/limiter.ts";
import { checkPassword, hashPassword, makeSalt } from "../server/password.ts";
import { Sessions, SESSION_TTL } from "../server/sessions.ts";
import { courierRank, isValidNewPassword, PASSWORD_MAX, PASSWORD_MIN } from "../shared/api.ts";
import { TEXTS } from "../src/lang/index.ts";

test("the hash is the one SHA256_PassHash gives in the game", () => {
  // The expected value was printed by a real SA-MP 0.3.7-R3 server.
  expect(hashPassword("secret12", "AbCdEfGhJkLmNpQr")).toBe("A080FFE121A60F87CCA4F0EC47219DE06C0D0767D1F3BDB3FAF6F2BBC9B4CD15");
});

test("old MD5 accounts have an empty salt", () => {
  expect(checkPassword("secret", "5ebe2294ecd0e0f08eab7690d2a6ee69", "")).toBe(true);
  expect(checkPassword("Secret", "5ebe2294ecd0e0f08eab7690d2a6ee69", "")).toBe(false);
});

test("salts are 16 letters and digits and do not repeat", () => {
  const salts = Array.from({ length: 200 }, makeSalt);
  expect(salts.every(salt => /^[A-Za-z2-9]{16}$/.test(salt))).toBe(true);
  expect(new Set(salts).size).toBe(200);
});

test("the limiter blocks, forgets with time and can be cleared", () => {
  let now = 0;
  const limiter = new Limiter(2, 1000, () => now);
  expect([limiter.take("a"), limiter.take("a"), limiter.take("a"), limiter.take("b")]).toEqual([true, true, false, true]);
  now = 1000;
  expect(limiter.take("a")).toBe(true);
  limiter.take("a");
  limiter.clear("a");
  expect(limiter.take("a")).toBe(true);
});

test("sessions expire", () => {
  let now = 0;
  const sessions = new Sessions(() => now);
  const token = sessions.create(7);
  expect(sessions.userId(token)).toBe(7);
  now = SESSION_TTL;
  expect(sessions.userId(token)).toBeNull();
});

test("courier ranks follow the game", () => {
  expect([0, 9, 10, 39, 40, 500].map(done => courierRank(done).rank)).toEqual([1, 1, 2, 4, 5, 5]);
  expect(courierRank(27)).toMatchObject({ rank: 3, progress: 7, isMax: false });
});

test("new passwords must also work in the game", () => {
  expect(["short12", "пароль123", "with space", "x".repeat(65)].some(isValidNewPassword)).toBe(false);
  expect(isValidNewPassword("Good-pass1")).toBe(true);
});

test("numbers and words in every language", () => {
  const coins = (lang: keyof typeof TEXTS) => [1, 3, 5, 11, 21, 48250].map(TEXTS[lang].profile.coins).map(s => s.replace(/\s/g, " "));
  expect(coins("ru")).toEqual(["1 монета", "3 монеты", "5 монет", "11 монет", "21 монета", "48 250 монет"]);
  expect(coins("uk")).toEqual(["1 монета", "3 монети", "5 монет", "11 монет", "21 монета", "48 250 монет"]);
  expect(coins("en")).toEqual(["1 coin", "3 coins", "5 coins", "11 coins", "21 coins", "48,250 coins"]);
  expect(TEXTS.en.money(-5000)).toBe("−$5,000");
});

test("password rules in the texts are the real ones", () => {
  for (const { errors, password } of Object.values(TEXTS)) {
    expect(errors.bad_new).toContain(String(PASSWORD_MIN));
    expect(errors.bad_new).toContain(String(PASSWORD_MAX));
    expect(password.hint).toContain(String(PASSWORD_MIN));
  }
});

test("no Russian letters in Ukrainian and no Cyrillic in English", () => {
  const all = (value: unknown): string => typeof value === "string" ? value : typeof value === "function" ? String(value(1, 2, 3))
    : value && typeof value === "object" ? Object.values(value).map(all).join(" ") : "";
  expect(all(TEXTS.uk)).not.toMatch(/[ыэъё]/i);
  expect(all(TEXTS.en)).not.toMatch(/[а-яёіїєґ]/i);
});
