"use client";

import Link from "next/link";
import { Flame, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { AppLogo } from "./AppLogo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { useProgression } from "./ProgressionProvider";
import { SoundToggle } from "./SoundToggle";
import { ThemeToggle } from "./ThemeToggle";

interface HeaderProps {
  level?: number;
  streak?: number;
  onLogoClick?: () => void;
}

export function Header({ level, streak, onLogoClick }: HeaderProps) {
  const { t } = useI18n();
  const { stats } = useProgression();

  const displayLevel = level ?? stats.level;
  const displayStreak = streak ?? stats.currentStreak;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-6">
        <Link
          href="/"
          onClick={onLogoClick}
          className="flex min-w-0 items-center gap-2.5 rounded-full pr-1 transition hover:opacity-90 sm:gap-3 sm:pr-2"
        >
          <AppLogo size={40} className="shrink-0 drop-shadow-sm" />
          <div className="min-w-0 leading-tight">
            <span className="block truncate font-[family-name:var(--font-heading)] text-sm font-extrabold tracking-tight text-slate-900 dark:text-slate-50 sm:text-lg">
              {t("app.name")}
            </span>
            <span className="block truncate text-[11px] font-semibold text-[#00A1E0] dark:text-[#4DC8F0]">
              {t("app.subtitle")}
            </span>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div
            className="hidden items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-950/50 dark:text-[#FFA300] dark:ring-[#FFA300]/30 sm:inline-flex"
            title={t("header.streakTitle")}
          >
            <Flame className="h-3.5 w-3.5 text-[#FFA300]" />
            <span className="font-display-num text-[11px]">
              {displayStreak}
            </span>
            <span>
              {displayStreak === 1
                ? t("header.streakDay")
                : t("header.streakDays")}
            </span>
          </div>

          <div
            className="hidden items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-200/80 dark:bg-blue-950/60 dark:text-sky-300 dark:ring-sky-500/30 md:inline-flex"
            title={t("header.levelTitle")}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#00A1E0] dark:text-sky-300" />
            <span className="font-display-num text-[11px]">
              {t("header.levelShort", { level: displayLevel })}
            </span>
          </div>

          <LanguageSwitcher />
          <SoundToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
