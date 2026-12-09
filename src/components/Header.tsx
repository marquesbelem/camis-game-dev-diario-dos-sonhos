"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Flame, Lock } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { AppLogo } from "./AppLogo";
import { PlayerHubModal } from "./AvatarProgressCard";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MascotSvg } from "./MascotSvg";
import { useProgression } from "./ProgressionProvider";
import { SoundToggle } from "./SoundToggle";
import { ThemeToggle } from "./ThemeToggle";

interface HeaderProps {
  level?: number;
  streak?: number;
  topbarMode?: "sticky" | "static";
  onLogoClick?: () => void;
}

export function Header({
  level,
  streak,
  topbarMode = "static",
  onLogoClick,
}: HeaderProps) {
  const { t } = useI18n();
  const { stats, activeTierIndex, isXpLocked, xpPulse } = useProgression();
  const [hubOpen, setHubOpen] = useState(false);
  const hubTriggerRef = useRef<HTMLButtonElement | null>(null);

  const displayLevel = level ?? stats.level;
  const displayStreak = streak ?? stats.currentStreak;

  const headerClass =
    topbarMode === "static"
      ? "relative z-20 border-b border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-slate-950"
      : "sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85";

  function handleOpenHub() {
    playClickSafely();
    setHubOpen(true);
  }

  function handleCloseHub() {
    playClickSafely();
    setHubOpen(false);
    setTimeout(() => hubTriggerRef.current?.focus(), 0);
  }

  return (
    <>
      <header className={headerClass}>
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3.5 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          <Link
            href="/"
            onClick={onLogoClick}
            className="flex min-w-0 items-center gap-2 rounded-full pr-1 transition hover:opacity-90 sm:gap-3 sm:pr-2"
          >
            <AppLogo size={38} className="shrink-0 drop-shadow-sm sm:h-10 sm:w-10" />
            <div className="min-w-0 leading-tight">
              <span className="block truncate font-[family-name:var(--font-heading)] text-sm font-extrabold tracking-tight text-slate-900 dark:text-slate-50 sm:text-lg">
                {t("app.name")}
              </span>
              <span className="hidden truncate text-[11px] font-semibold text-[#00A1E0] dark:text-[#4DC8F0] min-[420px]:block">
                {t("app.subtitle")}
              </span>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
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

            <LanguageSwitcher />
            <SoundToggle />
            <ThemeToggle />

            {/* Pílula HUD do Mini-Avatar no canto direito */}
            <button
              ref={hubTriggerRef}
              type="button"
              onClick={handleOpenHub}
              aria-haspopup="dialog"
              aria-expanded={hubOpen}
              aria-label={t("header.openPlayerHubAria", {
                level: displayLevel,
                tier: t(`prog.tier_${activeTierIndex}`),
              })}
              title={t("header.openPlayerHubAria", {
                level: displayLevel,
                tier: t(`prog.tier_${activeTierIndex}`),
              })}
              className={`group inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-2.5 shadow-sm transition hover:border-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-sky-400 ${
                xpPulse ? "camis-hud-xp-pulse" : ""
              }`}
            >
              <div className="relative flex h-8 w-8 shrink-0 items-center justify-center">
                <div className="camis-avatar-frame flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--tier-secondary)] bg-slate-50 p-0.5 dark:bg-slate-950">
                  <div className="camis-avatar-mascot h-6 w-6">
                    <MascotSvg stage={activeTierIndex} />
                  </div>
                </div>
                {isXpLocked && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 -right-0.5 inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-500 text-white shadow-sm"
                  >
                    <Lock className="h-2 w-2" />
                  </span>
                )}
              </div>

              <div className="flex flex-col items-start leading-none">
                <span className="font-display-num text-[11px] text-slate-900 dark:text-slate-100">
                  {t("header.levelShort", { level: displayLevel })}
                </span>
                <div className="mt-1 hidden h-1.5 w-12 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 sm:block">
                  <div
                    className="camis-xp-fill h-full rounded-full"
                    style={{ width: `${stats.tierProgressPct}%` }}
                  />
                </div>
              </div>
            </button>
          </div>
        </div>
      </header>

      <PlayerHubModal open={hubOpen} onClose={handleCloseHub} />
    </>
  );
}

function playClickSafely() {
  void import("@/lib/sound-effects").then(({ playSfx }) => playSfx("clique"));
}
