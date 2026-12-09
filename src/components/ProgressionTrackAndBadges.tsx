"use client";

import Image from "next/image";
import { Lock, Sparkles, Trophy, Unlock } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { TIERS } from "@/lib/gamification";
import { MascotSvg } from "./MascotSvg";
import { useProgression } from "./ProgressionProvider";
import { CardCrestWatermark } from "./VisualProgressionLayer";

export function ProgressionTrackSection() {
  const { t, formatNumber } = useI18n();
  const {
    stats,
    unlockedTierIndex,
    activeTierIndex,
    isXpLocked,
    selectTier,
  } = useProgression();

  return (
    <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <CardCrestWatermark />
      <div className="relative z-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white">
              {t("prog.tiersTitle")}
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {t("prog.tiersSub")}
            </p>
          </div>
          {isXpLocked && (
            <button
              type="button"
              onClick={() => selectTier(unlockedTierIndex)}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-300"
            >
              <Unlock className="h-3.5 w-3.5" />
              <span>
                {t("prog.resumeMaxBtn", {
                  tier: t(`prog.tier_${unlockedTierIndex}`),
                })}
              </span>
            </button>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TIERS.map((tier) => {
            const unlocked = stats.xp >= tier.minXp;
            const isActive = activeTierIndex === tier.index;
            const isMaxUnlocked = unlockedTierIndex === tier.index;

            let actionLabel = t("prog.tierLocked", {
              xp: formatNumber(tier.minXp),
            });
            if (unlocked) {
              if (isActive && isXpLocked) {
                actionLabel = t("prog.tierEquippedLocked");
              } else if (isActive) {
                actionLabel = t("prog.tierCurrent");
              } else if (isMaxUnlocked && isXpLocked) {
                actionLabel = t("prog.tierSelectToUnlockXp");
              } else {
                actionLabel = t("prog.tierUseLook");
              }
            }

            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => selectTier(tier.index)}
                aria-pressed={isActive}
                className={`camis-subcard flex items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                  isActive
                    ? "border-blue-500 bg-blue-50/70 ring-1 ring-blue-500/40 dark:border-sky-400 dark:bg-blue-950/40"
                    : unlocked
                      ? "border-slate-200 bg-slate-50/70 hover:border-blue-300 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-sky-500/40"
                      : "border-slate-200/80 bg-slate-50/40 opacity-65 dark:border-slate-800/80 dark:bg-slate-950/30"
                }`}
              >
                <div
                  className={`relative z-10 h-12 w-12 shrink-0 rounded-2xl bg-white p-1.5 shadow-sm dark:bg-slate-900 ${
                    unlocked ? "" : "grayscale"
                  }`}
                >
                  <MascotSvg stage={tier.index} />
                </div>

                <div className="relative z-10 min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {t(`prog.tier_${tier.index}`)}
                    </span>
                    <span className="font-display-num text-[11px] text-slate-500 dark:text-slate-400">
                      {formatNumber(tier.minXp)} XP
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-600 dark:text-slate-400">
                    {t(`prog.layer_${tier.index}`)}
                  </p>
                  <span
                    className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isActive
                        ? "bg-blue-600 text-white dark:bg-sky-400 dark:text-slate-950"
                        : unlocked
                          ? "bg-white text-blue-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-sky-300 dark:ring-slate-700"
                          : "bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {!unlocked && <Lock className="h-2.5 w-2.5" />}
                    {actionLabel}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function AchievementsAndCosmeticsSection() {
  const { t, formatNumber } = useI18n();
  const { stats, activeCosmetics, toggleAchievement } = useProgression();

  const unlockedCount = activeCosmetics.unlocked.length;
  const activeCount = activeCosmetics.activeIds.size;

  return (
    <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <CardCrestWatermark />
      <div className="relative z-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-500" />
              <h3 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white">
                {t("prog.achsTitle")}
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {t("prog.achsSub")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {t("prog.achsCounter", {
                n: unlockedCount,
                total: stats.badges.length,
              })}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/70 dark:text-sky-300">
              <Sparkles className="h-3 w-3" />
              {t("prog.achsActiveCount", { n: activeCount })}
            </span>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {stats.badges.map((badge) => {
            const isEquipped = activeCosmetics.activeIds.has(badge.id);

            return (
              <button
                key={badge.id}
                type="button"
                onClick={() => toggleAchievement(badge.id)}
                aria-pressed={badge.unlocked ? isEquipped : undefined}
                className={`camis-subcard flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  badge.unlocked
                    ? isEquipped
                      ? "border-blue-300 bg-blue-50/60 ring-1 ring-blue-300/60 dark:border-sky-400/50 dark:bg-blue-950/40"
                      : "border-slate-200 bg-white hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-sky-500/40"
                    : "border-slate-200 bg-slate-50/70 opacity-75 dark:border-slate-800 dark:bg-slate-950/60"
                }`}
              >
                <div
                  className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white p-2 shadow-sm dark:bg-slate-950 ${
                    badge.unlocked ? "" : "grayscale"
                  }`}
                >
                  <Image
                    src={badge.iconSrc}
                    alt={t(badge.titleKey)}
                    width={28}
                    height={28}
                    className="h-7 w-7 object-contain"
                  />
                </div>

                <div className="relative z-10 min-w-0 flex-1">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-sky-400">
                    {t(`prog.slot_${badge.slot}`)}
                  </span>
                  <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                    {t(badge.titleKey)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    {t(badge.descriptionKey)}
                  </p>

                  {!badge.unlocked && (
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-blue-500"
                        style={{ width: `${badge.progressPct}%` }}
                      />
                    </div>
                  )}

                  <span
                    className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      badge.unlocked
                        ? isEquipped
                          ? "bg-blue-600 text-white dark:bg-sky-400 dark:text-slate-950"
                          : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        : "bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-700"
                    }`}
                  >
                    {badge.unlocked
                      ? isEquipped
                        ? t("prog.statusActive")
                        : t("prog.statusInactive")
                      : t(badge.progressKey, {
                          cur: formatNumber(badge.progressCur),
                        })}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
