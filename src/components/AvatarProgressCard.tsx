"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronDown,
  ChevronUp,
  Flame,
  Lock,
  Sparkles,
  Unlock,
  X,
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { SUBLEVELS_PER_TIER, TIERS } from "@/lib/gamification";
import { playSfx } from "@/lib/sound-effects";
import { MascotSvg } from "./MascotSvg";
import { useProgression } from "./ProgressionProvider";
import {
  AchievementsAndCosmeticsSection,
  ProgressionTrackSection,
} from "./ProgressionTrackAndBadges";

export function AvatarProgressCard() {
  const { t, formatNumber } = useI18n();
  const { theme, mounted: themeMounted } = useTheme();
  const {
    stats,
    unlockedTierIndex,
    activeTierIndex,
    isXpLocked,
    cursorFx,
    activeCosmetics,
    mascotSpeech,
    cycleMascotTip,
    toggleCursorFx,
    selectTier,
  } = useProgression();

  const [drawerOpen, setDrawerOpen] = useState(false);

  const isDark = themeMounted && theme === "dark";
  const activeTier = TIERS[activeTierIndex] ?? TIERS[0];
  const nextTier = TIERS[activeTierIndex + 1];
  const symbolSrc = isDark ? activeTier.symbolDark : activeTier.symbolLight;

  const hasAura = Boolean(activeCosmetics.bestBySlot.aura);
  const hasIntenseAura =
    activeCosmetics.bestBySlot.aura?.id === "guardiao-semana";
  const titleBadge = activeCosmetics.bestBySlot.title;
  const crestBadge = activeCosmetics.bestBySlot.crest;

  return (
    <div className="space-y-4">
      <section className="camis-hero-card rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        {/* Selo de Canto (Slot: Crest) quando ativo */}
        {crestBadge && (
          <Image
            src={crestBadge.crestSrc}
            alt=""
            width={64}
            height={64}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 right-4 z-0 h-14 w-14 -rotate-12 opacity-15 dark:opacity-20"
          />
        )}

        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Esquerda: Avatar 3 anéis + Tier/Nível + fala curta */}
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={cycleMascotTip}
              aria-label={t("prog.avatarClickAria")}
              className="group relative flex h-20 w-20 shrink-0 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {hasAura && (
                <span
                  aria-hidden="true"
                  className={`camis-avatar-aura absolute -inset-1.5 rounded-full border-2 ${
                    hasIntenseAura ? "border-solid" : "border-dashed"
                  }`}
                  style={{
                    borderColor: hasIntenseAura
                      ? "var(--tier-tertiary)"
                      : "var(--tier-spark)",
                    boxShadow: "0 0 14px var(--tier-glow)",
                  }}
                />
              )}

              <div className="camis-avatar-frame relative flex h-[72px] w-[72px] items-center justify-center rounded-full border-[3px] border-[var(--tier-secondary)] bg-slate-50 p-1.5 shadow-sm transition-transform group-hover:scale-105 dark:bg-slate-950">
                <div className="camis-avatar-mascot h-12 w-12">
                  <MascotSvg stage={activeTierIndex} />
                </div>

                <Image
                  src={symbolSrc}
                  alt=""
                  width={22}
                  height={22}
                  aria-hidden="true"
                  className="absolute -right-1 -top-1 h-6 w-6 rounded-full border border-[var(--tier-secondary)] bg-white p-1 object-contain shadow-sm dark:bg-slate-900"
                />
              </div>

              <span className="absolute -bottom-1 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm dark:bg-sky-400 dark:text-slate-950">
                {t("header.levelShort", { level: stats.level })}
              </span>
            </button>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="tier-foil-title text-base font-extrabold text-slate-900 dark:text-white sm:text-lg">
                  {t("prog.tierAndLevel", {
                    tier: t(`prog.tier_${activeTierIndex}`),
                    level: stats.level,
                  })}
                </h3>

                {titleBadge && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:border-sky-500/30 dark:bg-blue-950/60 dark:text-sky-300">
                    <Sparkles className="h-3 w-3" />
                    {t(`prog.title_${titleBadge.id}`)}
                  </span>
                )}

                {stats.prestigeStars > 0 && (
                  <span className="inline-flex items-center rounded-full bg-gradient-to-r from-violet-600 via-pink-500 to-amber-500 px-2.5 py-0.5 text-[11px] font-bold text-white">
                    {t("prog.prestigePill", { n: stats.prestigeStars })}
                  </span>
                )}

                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-display-num text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {isXpLocked
                    ? t("prog.xpPausedPill")
                    : t("prog.xpPill", { xp: formatNumber(stats.xp) })}
                </span>
              </div>

              <p className="line-clamp-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                {t(mascotSpeech.key, mascotSpeech.vars)}
              </p>
            </div>
          </div>

          {/* Direita: Barra única de XP + miniatura inline do próximo Tier + pílulas + gaveta Detalhes */}
          <div className="flex flex-col gap-2 sm:min-w-[280px] sm:items-end">
            <div className="w-full space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <span>{t(stats.levelTitleKey)}</span>
                <span className="inline-flex items-center gap-1.5">
                  {nextTier ? (
                    <>
                      <span className="inline-block h-4 w-4">
                        <MascotSvg stage={nextTier.index} />
                      </span>
                      <span>
                        {t("prog.nextInline", {
                          tier: t(`prog.tier_${nextTier.index}`),
                          n: formatNumber(stats.xpRemainingToNext),
                        })}
                      </span>
                    </>
                  ) : (
                    <span>
                      {t("prog.nextMaxInline", {
                        n: stats.prestigeStars + 1,
                        xp: formatNumber(stats.xpRemainingToNext),
                      })}
                    </span>
                  )}
                </span>
              </div>

              <div className="relative h-2.5 w-full overflow-hidden rounded-full border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                <div
                  className="camis-xp-fill relative h-full rounded-full"
                  style={{ width: `${stats.tierProgressPct}%` }}
                >
                  <span className="camis-xp-spark absolute right-0 top-1/2 h-2.5 w-2.5 -translate-y-1/2 translate-x-1/3 rounded-full bg-white opacity-80" />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-950/50 dark:text-[#FFA300] dark:ring-[#FFA300]/30">
                <Flame className="h-3 w-3 text-[#FFA300]" />
                {t("prog.streakPill", { n: stats.currentStreak })}
              </span>

              <button
                type="button"
                onClick={toggleCursorFx}
                aria-pressed={cursorFx}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  cursorFx
                    ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-sky-500/30 dark:bg-blue-950/60 dark:text-sky-300"
                    : "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                }`}
              >
                {cursorFx ? t("prog.cursorOn") : t("prog.cursorOff")}
              </button>

              <button
                type="button"
                aria-expanded={drawerOpen}
                onClick={() => {
                  playSfx("clique");
                  setDrawerOpen((o) => !o);
                }}
                className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-slate-800 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
              >
                <span>
                  {drawerOpen ? t("prog.detailsClose") : t("prog.detailsOpen")}
                </span>
                {drawerOpen ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>
            </div>
          </div>
        </div>

        {isXpLocked && (
          <div className="relative z-10 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              {t("prog.xpLockedBanner", {
                cur: t(`prog.tier_${activeTierIndex}`),
                max: t(`prog.tier_${unlockedTierIndex}`),
              })}
            </span>
            <button
              type="button"
              onClick={() => selectTier(unlockedTierIndex)}
              className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-amber-700"
            >
              <Unlock className="h-3 w-3" />
              {t("prog.resumeMaxBtn", {
                tier: t(`prog.tier_${unlockedTierIndex}`),
              })}
            </button>
          </div>
        )}
      </section>

      {/* Gaveta Detalhes recolhida por padrão: Prévia da Próxima Evolução + Subníveis + Camadas */}
      {drawerOpen && (
        <div className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 bg-slate-50 p-1.5 dark:border-slate-700 dark:bg-slate-950">
                <MascotSvg
                  stage={nextTier ? nextTier.index : activeTierIndex}
                />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-sky-400">
                  {nextTier ? t("prog.nextKicker") : t("prog.nextMaxKicker")}
                </span>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {nextTier
                    ? t(`prog.tier_${nextTier.index}`)
                    : t("prog.nextMaxTitle", { n: stats.prestigeStars + 1 })}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {nextTier
                    ? t("prog.nextUnlockDesc", {
                        layer: t(`prog.layer_${nextTier.index}`),
                      })
                    : t("prog.nextMaxDesc")}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t("prog.sublevelTxt", {
                  s: stats.subLevel,
                  total: SUBLEVELS_PER_TIER,
                  pct: stats.tierProgressPct,
                })}
              </p>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: SUBLEVELS_PER_TIER }).map((_, idx) => {
                  const step = idx + 1;
                  const done = step < stats.subLevel;
                  const current = step === stats.subLevel;
                  return (
                    <span
                      key={step}
                      className={`h-2.5 w-2.5 rounded-full ${
                        current
                          ? "scale-125 bg-amber-400 shadow-sm"
                          : done
                            ? "bg-blue-500 dark:bg-sky-400"
                            : "bg-slate-200 dark:bg-slate-700"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
            {TIERS.slice(0, activeTierIndex + 1).map((tier) => (
              <span
                key={tier.id}
                className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-sky-300"
              >
                ✓ {t(`prog.layer_${tier.index}`)}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

type HubTab = "summary" | "tiers" | "achievements";

interface PlayerHubModalProps {
  open: boolean;
  onClose: () => void;
}

export function PlayerHubModal({ open, onClose }: PlayerHubModalProps) {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<HubTab>("summary");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const tabs: { id: HubTab; label: string }[] = [
    { id: "summary", label: t("prog.hubTabSummary") },
    { id: "tiers", label: t("prog.hubTabTiers") },
    { id: "achievements", label: t("prog.hubTabAchievements") },
  ];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-hub-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-5"
    >
      <div className="relative flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 shadow-2xl dark:border-slate-700 dark:bg-slate-950">
        {/* Cabeçalho fixo do Popup Hub */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2
              id="player-hub-modal-title"
              className="tier-foil-title text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl"
            >
              {t("prog.hubTitle")}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t("prog.hubSubtitle")}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div
              role="tablist"
              aria-label={t("prog.hubTitle")}
              className="inline-flex rounded-full border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800"
            >
              {tabs.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => {
                      if (!selected) {
                        playSfx("tab");
                        setActiveTab(tab.id);
                      }
                    }}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                      selected
                        ? "bg-blue-600 text-white shadow-sm dark:bg-sky-400 dark:text-slate-950"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t("prog.hubCloseAria")}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Corpo com rolagem interna suave */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {activeTab === "summary" && <AvatarProgressCard />}
          {activeTab === "tiers" && <ProgressionTrackSection />}
          {activeTab === "achievements" && <AchievementsAndCosmeticsSection />}
        </div>
      </div>
    </div>,
    document.body
  );
}
