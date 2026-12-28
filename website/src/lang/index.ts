import { createContext, useContext } from "react";
import { ApiError } from "../api.ts";
import { en } from "./en.ts";
import { ru } from "./ru.ts";
import type { ErrorKey, Text } from "./ru.ts";
import { uk } from "./uk.ts";

export type { ErrorKey, Text };
export const TEXTS = { uk, en, ru };
export type Lang = keyof typeof TEXTS;
export const LANGS: { code: Lang; short: string; name: string }[] = [
  { code: "uk", short: "UA", name: "Українська" },
  { code: "en", short: "EN", name: "English" },
  { code: "ru", short: "RU", name: "Русский" },
];

const KEY = "myrp_lang";
const isLang = (value: string | null | undefined): value is Lang => !!value && Object.hasOwn(TEXTS, value);

/** The saved choice, then the first known language of the browser, then English. */
export function firstLang(): Lang {
  let saved: string | null = null;
  try { saved = localStorage.getItem(KEY); } catch { /* storage is turned off: the choice lasts until reload */ }
  if (isLang(saved)) return saved;
  return navigator.languages.map(tag => tag.split("-")[0]).find(isLang) ?? "en";
}

export function saveLang(lang: Lang) {
  try { localStorage.setItem(KEY, lang); } catch { /* see firstLang */ }
}

export const LangContext = createContext<{ lang: Lang; setLang: (lang: Lang) => void }>({ lang: "en", setLang: () => {} });
export const useLang = () => useContext(LangContext);
export const useText = (): Text => TEXTS[useLang().lang];

/** Errors are kept as keys and not as texts, so a message on the screen changes with the language too. */
export function errorKey(error: unknown): ErrorKey {
  return error instanceof ApiError && Object.hasOwn(ru.errors, error.code) ? error.code : "server_error";
}
