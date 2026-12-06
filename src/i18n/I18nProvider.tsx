"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import enDict from "./en.json";
import ptDict from "./pt.json";

export type Language = "pt" | "en";

type Dict = Record<string, string>;
const DICTS: Record<Language, Dict> = {
  pt: ptDict,
  en: enDict,
};

const LANG_STORAGE_KEY = "diario-sonhos-lang";
const LANG_CHANGE_EVENT = "diario-sonhos-lang-change";

interface I18nContextValue {
  lang: Language;
  locale: "pt-BR" | "en-US";
  setLang: (lang: Language) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  formatNumber: (value: number) => string;
  formatDreamDate: (dateStr: string) => string;
  mounted: boolean;
}

const I18nContext = createContext<I18nContextValue>({
  lang: "pt",
  locale: "pt-BR",
  setLang: () => {},
  t: (key) => ptDict[key as keyof typeof ptDict] ?? key,
  formatNumber: (value) => String(value),
  formatDreamDate: (dateStr) => dateStr,
  mounted: false,
});

function subscribeLang(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LANG_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LANG_CHANGE_EVENT, callback);
  };
}

function getLangSnapshot(): Language {
  try {
    return window.localStorage.getItem(LANG_STORAGE_KEY) === "en" ? "en" : "pt";
  } catch {
    return "pt";
  }
}

function getServerLangSnapshot(): Language {
  // PT-BR é o padrão e fallback obrigatório
  return "pt";
}

function subscribeEmpty() {
  return () => {};
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore(
    subscribeLang,
    getLangSnapshot,
    getServerLangSnapshot
  );
  const mounted = useSyncExternalStore(
    subscribeEmpty,
    () => true,
    () => false
  );

  const locale: "pt-BR" | "en-US" = lang === "en" ? "en-US" : "pt-BR";

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLang = useCallback((nextLang: Language) => {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(LANG_CHANGE_EVENT));
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>): string => {
      const activeDict = DICTS[lang] || DICTS.pt;
      let text = activeDict[key] ?? DICTS.pt[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          text = text.replaceAll(`{${k}}`, String(v));
        }
      }
      return text;
    },
    [lang]
  );

  const formatNumber = useCallback(
    (value: number): string => {
      return new Intl.NumberFormat(locale).format(value);
    },
    [locale]
  );

  const formatDreamDate = useCallback(
    (dateStr: string): string => {
      const [y, m, d] = dateStr.split("-").map(Number);
      if (!y || !m || !d) return dateStr;
      const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
      return new Intl.DateTimeFormat(locale, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "UTC",
      }).format(dt);
    },
    [locale]
  );

  return (
    <I18nContext.Provider
      value={{
        lang,
        locale,
        setLang,
        t,
        formatNumber,
        formatDreamDate,
        mounted,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
