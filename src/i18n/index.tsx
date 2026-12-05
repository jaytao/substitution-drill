// The interface text for each base language, and a hook to read it.
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { DEFAULT_BASE } from "../languages/index.ts";
import type { BaseCode } from "../languages/types.ts";
import * as en from "./en.ts";

export type Key = keyof typeof en.en;
export type Strings = Record<Key, string>;

/** Every base language's interface text. Add a new one here with its file. */
export const bases: Record<BaseCode, { strings: Strings; short: string }> = {
  en: { strings: en.en, short: en.short },
};

export interface I18n {
  base: BaseCode;
  /** The text for a key, with each {name} filled in. */
  t: (key: Key, values?: Record<string, string | number>) => string;
  /** A language's name in the base language, from the browser's own list, like "Chinese". */
  languageName: (code: string) => string;
  /** Items joined as a list, like "HSK 3 and HSK 4". */
  list: (items: string[]) => string;
}

export function makeI18n(base: BaseCode): I18n {
  const strings = (bases[base] ?? bases[DEFAULT_BASE]).strings;
  const t: I18n["t"] = (key, values = {}) =>
    strings[key].replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match));
  const names = new Intl.DisplayNames([base], { type: "language" });
  return {
    base,
    t,
    languageName: (code) => names.of(code) ?? code,
    list: (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")}${t("list.and")}${items.at(-1)}`),
  };
}

const Context = createContext<I18n>(makeI18n(DEFAULT_BASE));

export function I18nProvider({ base, children }: { base: BaseCode; children: ReactNode }) {
  const i18n = useMemo(() => makeI18n(base), [base]);
  return <Context value={i18n}>{children}</Context>;
}

export const useI18n = () => useContext(Context);
