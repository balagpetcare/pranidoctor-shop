"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";

import { DEFAULT_LANGUAGE, DICTIONARIES, LANGUAGES, type LanguageCode, type MessageKey } from "./messages";

const STORAGE_KEY = "__PD_SHOP_LANG__";
const listeners = new Set<() => void>();

function readStored(): LanguageCode {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    return LANGUAGES.some((l) => l.code === v) ? (v as LanguageCode) : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

type Vars = Record<string, string | number>;

type I18nValue = {
  lang: LanguageCode;
  setLang: (l: LanguageCode) => void;
  /** Translate a key; `{name}` placeholders are filled from `vars`. */
  t: (key: MessageKey, vars?: Vars) => string;
  /** Format a number in the active language's digits. */
  n: (value: number) => string;
  /** Format an amount as Bangladeshi taka. */
  money: (value: number) => string;
  date: (iso: string) => string;
};

const Ctx = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  // Server and first client render both use the default (English); the stored choice is applied
  // right after hydration without a setState-in-effect.
  const lang = useSyncExternalStore(subscribe, readStored, () => DEFAULT_LANGUAGE);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: LanguageCode) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* private mode: the choice just won't persist */
    }
    listeners.forEach((cb) => cb());
  }, []);

  const value = useMemo<I18nValue>(() => {
    const dict = DICTIONARIES[lang];
    const locale = LANGUAGES.find((l) => l.code === lang)?.locale ?? "en-US";
    const nf = new Intl.NumberFormat(locale);
    return {
      lang,
      setLang,
      t: (key, vars) => {
        const raw = dict[key] ?? key;
        return vars ? raw.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`)) : raw;
      },
      n: (v) => nf.format(v),
      money: (v) => `৳${nf.format(v)}`,
      date: (iso) => new Date(iso).toLocaleDateString(locale),
    };
  }, [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18nValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n must be used inside I18nProvider");
  return v;
}
