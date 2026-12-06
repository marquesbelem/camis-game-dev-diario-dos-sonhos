"use client";

import { Moon, Sun } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { playSfx } from "@/lib/sound-effects";
import { useTheme } from "./ThemeProvider";

export function ThemeToggle() {
  const { t } = useI18n();
  const { theme, toggleTheme, mounted } = useTheme();
  const isDark = mounted && theme === "dark";

  return (
    <button
      type="button"
      onClick={() => {
        playSfx("clique");
        toggleTheme();
      }}
      aria-label={isDark ? t("header.themeLight") : t("header.themeDark")}
      title={isDark ? t("header.themeLightTitle") : t("header.themeDarkTitle")}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-blue-400 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-sky-300 dark:hover:border-sky-400 sm:h-10 sm:w-10"
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
