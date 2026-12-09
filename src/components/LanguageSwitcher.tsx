"use client";

import { useI18n } from "@/i18n/I18nProvider";
import { playSfx } from "@/lib/sound-effects";

export function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t("header.langAria")}
      className="inline-flex items-center rounded-full border border-slate-200 bg-white p-0.5 shadow-sm dark:border-slate-700 dark:bg-slate-900"
    >
      {(["pt", "en"] as const).map((code) => {
        const active = lang === code;
        return (
          <button
            key={code}
            type="button"
            aria-pressed={active}
            onClick={() => {
              if (!active) {
                playSfx("clique");
                setLang(code);
              }
            }}
            className={`rounded-full px-2 py-1 text-[11px] font-bold uppercase tracking-wide transition sm:px-2.5 sm:py-1.5 ${
              active
                ? "bg-blue-600 text-white shadow-sm dark:bg-sky-400 dark:text-slate-950"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
            }`}
          >
            {code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
