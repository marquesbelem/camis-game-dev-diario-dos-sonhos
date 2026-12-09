"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  Flame,
  Heart,
  History,
  Layers,
  PlusCircle,
  Sparkles,
  Trophy,
  Upload,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { translateSuggestionTag } from "@/lib/cec-scale";
import { exportAllDreamsJson, importDreamsFromJson } from "@/lib/db";
import type { GamificationStats } from "@/lib/gamification";
import { playSfx } from "@/lib/sound-effects";
import type { DreamEntry } from "@/lib/types";
import type { FilterOption } from "./DreamList";
import { useProgression } from "./ProgressionProvider";
import {
  AchievementsAndCosmeticsSection,
  ProgressionTrackSection,
} from "./ProgressionTrackAndBadges";
import { ReminderSettingsCard } from "./ReminderSystem";
import { CardCrestWatermark } from "./VisualProgressionLayer";

interface ExplorerDashboardProps {
  stats: GamificationStats;
  onEditDream: (dream: DreamEntry) => void;
  onCreateNew?: () => void;
  onOpenDiaryWithFilter?: (filter: FilterOption) => void;
}

export function ExplorerDashboard({
  stats,
  onEditDream,
  onCreateNew,
  onOpenDiaryWithFilter,
}: ExplorerDashboardProps) {
  const { lang, t, formatNumber, formatDreamDate } = useI18n();
  const { activeCosmetics } = useProgression();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupFeedback, setBackupFeedback] = useState("");
  const [showJourney, setShowJourney] = useState(true);
  const [journeyTab, setJourneyTab] = useState<"tiers" | "badges">("tiers");

  async function handleExport() {
    const json = await exportAllDreamsJson();
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `diario-dos-sonhos-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    playSfx("copy");
    setBackupFeedback(t("explorer.exportSuccess"));
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      const count = await importDreamsFromJson(content);
      playSfx("save");
      setBackupFeedback(t("explorer.importSuccess", { count }));
    } catch (err) {
      playSfx("error");
      setBackupFeedback(
        err instanceof Error ? err.message : t("explorer.importError")
      );
    } finally {
      e.target.value = "";
    }
  }

  const totalDist = Math.max(1, stats.totalDreams);
  const pendingCount = stats.pendingReviewDreams.length;

  return (
    <div className="space-y-6">
      {/* Zona 1: Cabeçalho, Ações Rápidas & KPIs 2x2 Mobile-First */}
      <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <CardCrestWatermark />
        <div className="relative z-10">
          <p className="text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-sky-300">
            {t("dash.headerKicker")}
          </p>
          <h1 className="tier-foil-title mt-1 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            {t("dash.headerTitle")}
          </h1>
          <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
            {t("dash.headerSub")}
          </p>

          {/* Ações Rápidas */}
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            {onCreateNew && (
              <button
                type="button"
                onClick={() => {
                  playSfx("clique");
                  onCreateNew();
                }}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>{t("dash.actionNewDream")}</span>
              </button>
            )}
            {onOpenDiaryWithFilter && (
              <button
                type="button"
                onClick={() => {
                  playSfx("tab");
                  onOpenDiaryWithFilter("all");
                }}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <BookOpen
                  className="h-4 w-4 text-blue-600 dark:text-sky-400"
                  aria-hidden="true"
                />
                <span>
                  {t("dash.actionViewDiary", {
                    count: formatNumber(stats.totalDreams),
                  })}
                </span>
              </button>
            )}
            <Link
              href="/guia-escala-cec"
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <BookOpenCheck
                className="h-4 w-4 text-blue-600 dark:text-sky-400"
                aria-hidden="true"
              />
              <span>{t("dash.actionCecGuide")}</span>
            </Link>
          </div>

          {/* Grade KPI 2x2 no Mobile / 4 colunas no Desktop */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="camis-subcard rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <BookOpen
                  className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400"
                  aria-hidden="true"
                />
                <span>{t("dash.kpiDreams")}</span>
              </div>
              <p className="mt-1 font-display-num text-lg font-extrabold text-slate-900 dark:text-white">
                {formatNumber(stats.totalDreams)}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                {t("dash.kpiDreamsSub", {
                  symbols: formatNumber(stats.uniqueSymbolsCount),
                })}
              </p>
            </div>

            <div className="camis-subcard rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <Flame
                  className="h-3.5 w-3.5 text-[#FFA300]"
                  aria-hidden="true"
                />
                <span>{t("dash.kpiStreak")}</span>
              </div>
              <p className="mt-1 font-display-num text-lg font-extrabold text-slate-900 dark:text-white">
                {t("dash.kpiStreakValue", { n: stats.currentStreak })}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                {t("dash.kpiStreakSub", { best: stats.bestStreak })}
              </p>
            </div>

            <div className="camis-subcard rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <History
                  className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
                <span>{t("dash.kpiReviews")}</span>
              </div>
              <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
                {pendingCount > 0
                  ? t("dash.kpiReviewsPending", { n: pendingCount })
                  : t("dash.kpiReviewsClear")}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                {t("dash.kpiReviewsSub", {
                  done: formatNumber(stats.reviewedCount),
                })}
              </p>
            </div>

            <div className="camis-subcard rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <Sparkles
                  className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400"
                  aria-hidden="true"
                />
                <span>{t("dash.kpiProgress")}</span>
              </div>
              <p className="mt-1 truncate text-sm font-extrabold text-slate-900 dark:text-white">
                {t("dash.kpiProgressValue", {
                  level: stats.level,
                  xp: formatNumber(stats.xp),
                })}
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="truncate text-[11px] font-semibold text-blue-700 dark:text-sky-300">
                  {t(`prog.tier_${stats.tierIndex}`)}
                </span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="camis-xp-fill h-full rounded-full"
                    style={{ width: `${stats.tierProgressPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Zona 2: Escala CEC & Padrões dos Sonhos */}
      <div className="space-y-4">
        <p className="px-1 text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-sky-300">
          {t("dash.groupCecKicker")}
        </p>

        {/* Radar de Revisão (3 a 7 dias) */}
        <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <CardCrestWatermark />
          <div className="relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History
                  className="h-5 w-5 text-blue-600 dark:text-sky-400"
                  aria-hidden="true"
                />
                <h2 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white">
                  {t("explorer.radarTitle")}
                </h2>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                  pendingCount > 0
                    ? "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300"
                    : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                }`}
              >
                {pendingCount > 0
                  ? t("dash.radarCountPending", {
                      n: formatNumber(pendingCount),
                    })
                  : t("dash.radarCountClear")}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {t("explorer.radarDesc")}
            </p>

            {pendingCount === 0 ? (
              <p className="camis-subcard mt-4 rounded-2xl border border-slate-200/70 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                {t("explorer.radarEmpty")}
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {stats.pendingReviewDreams.slice(0, 5).map((dream) => (
                  <div
                    key={dream.id}
                    className="camis-subcard flex flex-col gap-2.5 rounded-2xl border border-blue-100 bg-blue-50/60 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-sky-500/20 dark:bg-slate-950"
                  >
                    <div className="relative z-10 min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {dream.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {t("explorer.radarItemMeta", {
                          date: formatDreamDate(dream.dreamDate),
                          total: dream.cecTotal,
                        })}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onEditDream(dream)}
                      className="relative z-10 min-h-[40px] w-full shrink-0 rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700 sm:w-auto dark:bg-sky-400 dark:text-slate-950"
                    >
                      {t("explorer.radarReviewBtn")}
                    </button>
                  </div>
                ))}

                {pendingCount > 5 && onOpenDiaryWithFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      playSfx("tab");
                      onOpenDiaryWithFilter("pending");
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-sky-300"
                  >
                    <span>
                      {t("dash.radarViewAllBtn", {
                        count: formatNumber(pendingCount),
                      })}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        <ReminderSettingsCard />

        {/* Grade 2 colunas: Distribuição CEC clicável + Símbolos & Sentimentos */}
        <div className="grid gap-4 md:grid-cols-2">
          <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <CardCrestWatermark />
            <div className="relative z-10">
              <div className="flex items-center gap-2">
                <Layers
                  className="h-5 w-5 text-blue-600 dark:text-sky-400"
                  aria-hidden="true"
                />
                <h2 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white">
                  {t("explorer.cecDistTitle")}
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {t("dash.cecDistSub")}
              </p>
              <div className="mt-4 space-y-2.5 text-xs">
                {(
                  [
                    {
                      category: "espiritual",
                      label: t("explorer.cecSpiritual"),
                      count: stats.cecDistribution.espiritual,
                      color: "bg-blue-600 dark:bg-sky-400",
                    },
                    {
                      category: "observacao",
                      label: t("explorer.cecObs"),
                      count: stats.cecDistribution.observacao,
                      color: "bg-amber-400",
                    },
                    {
                      category: "comum",
                      label: t("explorer.cecCommon"),
                      count: stats.cecDistribution.comum,
                      color: "bg-slate-400 dark:bg-slate-500",
                    },
                  ] as const
                ).map((row) => {
                  const pct = Math.round((row.count / totalDist) * 100);
                  const displayPct = stats.totalDreams === 0 ? 0 : pct;
                  return (
                    <button
                      key={row.category}
                      type="button"
                      onClick={() => {
                        playSfx("chip");
                        onOpenDiaryWithFilter?.(row.category);
                      }}
                      className="camis-subcard group w-full rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 text-left transition hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:bg-slate-900"
                    >
                      <div className="flex items-center justify-between gap-2 font-semibold text-slate-700 dark:text-slate-300">
                        <span>{row.label}</span>
                        <span>
                          {formatNumber(row.count)} ({displayPct}%)
                        </span>
                      </div>
                      <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full ${row.color}`}
                          style={{ width: `${displayPct}%` }}
                        />
                      </div>
                      {row.count > 0 && onOpenDiaryWithFilter && (
                        <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-sky-400">
                          <span>{t("dash.viewInDiaryHint")}</span>
                          <ArrowRight
                            className="h-3 w-3 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <CardCrestWatermark />
            <div className="relative z-10 space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <Compass
                    className="h-5 w-5 text-blue-600 dark:text-sky-400"
                    aria-hidden="true"
                  />
                  <h2 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white">
                    {t("dash.patternsCardTitle")}
                  </h2>
                </div>
                <p className="mt-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t("dash.patternsSymbolsLabel")}
                </p>
                {stats.topSymbols.length === 0 ? (
                  <div className="mt-2 space-y-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t("explorer.symbolsEmpty")}
                    </p>
                    {onCreateNew && (
                      <button
                        type="button"
                        onClick={onCreateNew}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1.5 text-[11px] font-bold text-blue-700 transition hover:bg-blue-100 dark:bg-blue-950/70 dark:text-sky-300"
                      >
                        <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t("dash.patternsLogCta")}</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {stats.topSymbols.map((item) => (
                      <span
                        key={item.symbol}
                        className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/70 dark:text-sky-300"
                      >
                        <span>#{item.symbol}</span>
                        <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white dark:bg-sky-400 dark:text-slate-950">
                          {formatNumber(item.count)}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <Heart
                    className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400"
                    aria-hidden="true"
                  />
                  <span>{t("dash.patternsFeelingsLabel")}</span>
                </p>
                {stats.topFeelings.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {t("dash.patternsFeelingsEmpty")}
                  </p>
                ) : (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {stats.topFeelings.map((item) => (
                      <span
                        key={item.feeling}
                        className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <span>{translateSuggestionTag(item.feeling, lang)}</span>
                        <span className="rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-800 dark:bg-slate-700 dark:text-slate-100">
                          {formatNumber(item.count)}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Zona 3: Privacidade & Backup Local JSON */}
      <div className="space-y-3">
        <p className="px-1 text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-sky-300">
          {t("dash.groupDataKicker")}
        </p>
        <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <CardCrestWatermark />
          <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white">
                {t("explorer.backupTitle")}
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {t("explorer.backupDesc")}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-600 sm:flex-initial dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t("explorer.exportBtn")}</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 sm:flex-initial dark:bg-sky-400 dark:text-slate-950"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t("explorer.importBtn")}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImport}
                className="hidden"
              />
            </div>
          </div>
          {backupFeedback && (
            <p className="relative z-10 mt-3 text-xs font-semibold text-blue-600 dark:text-sky-400">
              {backupFeedback}
            </p>
          )}
        </section>
      </div>

      {/* Zona 4: Jornada Visual & Conquistas (com abas + recolhível para mobile) */}
      <div className="space-y-3">
        <p className="px-1 text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-sky-300">
          {t("dash.groupJourneyKicker")}
        </p>

        <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <CardCrestWatermark />
          <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Trophy
                  className="h-4 w-4 text-amber-500"
                  aria-hidden="true"
                />
                <h2 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white">
                  {t("dash.journeyToggleTitle")}
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {t("dash.journeyToggleSub")}
              </p>
            </div>

            <button
              type="button"
              aria-expanded={showJourney}
              onClick={() => {
                playSfx("tab");
                setShowJourney((prev) => !prev);
              }}
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 self-start rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:self-center dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span>
                {showJourney
                  ? t("dash.collapseJourney")
                  : t("dash.expandJourney")}
              </span>
              {showJourney ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {showJourney && (
            <div className="relative z-10 mt-4 grid grid-cols-2 gap-1.5 rounded-full bg-slate-100 p-1 sm:inline-grid dark:bg-slate-800">
              <button
                type="button"
                aria-pressed={journeyTab === "tiers"}
                onClick={() => {
                  if (journeyTab !== "tiers") playSfx("tab");
                  setJourneyTab("tiers");
                }}
                className={`min-h-[36px] rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  journeyTab === "tiers"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-sky-300"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                }`}
              >
                {t("dash.tabTiers")}
              </button>
              <button
                type="button"
                aria-pressed={journeyTab === "badges"}
                onClick={() => {
                  if (journeyTab !== "badges") playSfx("tab");
                  setJourneyTab("badges");
                }}
                className={`min-h-[36px] rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  journeyTab === "badges"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-sky-300"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                }`}
              >
                {t("dash.tabAchievements", {
                  unlocked: activeCosmetics.unlocked.length,
                  total: stats.badges.length,
                })}
              </button>
            </div>
          )}
        </section>

        {showJourney &&
          (journeyTab === "tiers" ? (
            <ProgressionTrackSection />
          ) : (
            <AchievementsAndCosmeticsSection />
          ))}
      </div>
    </div>
  );
}
