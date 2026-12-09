"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  Edit3,
  Heart,
  History,
  Layers,
  Library,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import {
  classifyCecScore,
  getClarityOptions,
  getConfirmationOptions,
  getEmotionOptions,
  translateSuggestionTag,
} from "@/lib/cec-scale";
import { applyGroupBatchReview, db } from "@/lib/db";
import {
  computeGamificationStats,
  isPendingSevenDayReview,
} from "@/lib/gamification";
import { playSfx } from "@/lib/sound-effects";
import type { ConfirmationScore, DreamEntry } from "@/lib/types";
import { useTodayDateString } from "@/lib/use-today";
import { CardCrestWatermark } from "./VisualProgressionLayer";

interface DreamGroupReviewProps {
  groupName: string;
  dreams: DreamEntry[];
  onBackToIndividual: () => void;
  onExitGroup: () => void;
  onManageGroup: () => void;
  onEditDream: (dream: DreamEntry) => void;
  onBatchReviewed?: (groupName: string, deltaXp: number) => void;
}

export function DreamGroupReview({
  groupName,
  dreams,
  onBackToIndividual,
  onExitGroup,
  onManageGroup,
  onEditDream,
  onBatchReviewed,
}: DreamGroupReviewProps) {
  const { lang, t, formatDreamDate, formatNumber } = useI18n();
  const todayStr = useTodayDateString();
  const [sortOrder, setSortOrder] = useState<"chrono" | "recent">("chrono");
  const [copiedGroup, setCopiedGroup] = useState(false);
  const [batchNote, setBatchNote] = useState("");
  const [batchConf, setBatchConf] = useState<ConfirmationScore | null>(null);
  const [savingBatch, setSavingBatch] = useState(false);

  const orderedDreams = useMemo(() => {
    const copy = [...dreams];
    copy.sort((a, b) => {
      const cmp = a.dreamDate.localeCompare(b.dreamDate);
      if (cmp !== 0) return sortOrder === "chrono" ? cmp : -cmp;
      return sortOrder === "chrono"
        ? (a.id ?? 0) - (b.id ?? 0)
        : (b.id ?? 0) - (a.id ?? 0);
    });
    return copy;
  }, [dreams, sortOrder]);

  const metrics = useMemo(() => {
    const count = Math.max(1, dreams.length);
    let cecSum = 0;
    let claritySum = 0;
    let emotionSum = 0;
    let confSum = 0;
    let minCec = 15;
    let maxCec = 0;
    let reviewedCount = 0;
    let pendingCount = 0;

    const symbolCounts = new Map<string, number>();
    const feelingCounts = new Map<string, number>();
    const dates: string[] = [];

    for (const d of dreams) {
      cecSum += d.cecTotal;
      claritySum += d.clarity;
      emotionSum += d.emotion;
      confSum += d.confirmation;
      if (d.cecTotal < minCec) minCec = d.cecTotal;
      if (d.cecTotal > maxCec) maxCec = d.cecTotal;
      if (d.reviewedAt || d.sevenDayReview?.trim() || d.confirmation > 0) {
        reviewedCount += 1;
      }
      if (isPendingSevenDayReview(d, todayStr)) {
        pendingCount += 1;
      }
      if (d.dreamDate) dates.push(d.dreamDate);

      const seenSymbolsInDream = new Set<string>();
      for (const rawSym of d.symbols ?? []) {
        const clean = rawSym.trim().toLowerCase();
        if (!clean || seenSymbolsInDream.has(clean)) continue;
        seenSymbolsInDream.add(clean);
        symbolCounts.set(clean, (symbolCounts.get(clean) || 0) + 1);
      }

      for (const rawFeeling of d.wakeFeelings ?? []) {
        const clean = rawFeeling.trim();
        if (!clean) continue;
        feelingCounts.set(clean, (feelingCounts.get(clean) || 0) + 1);
      }
    }

    dates.sort();
    const sortedSymbols = Array.from(symbolCounts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([symbol, cnt]) => ({ symbol, count: cnt }));
    const repeatedSymbolsCount = sortedSymbols.filter(
      (s) => s.count >= 2
    ).length;
    const sortedFeelings = Array.from(feelingCounts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([feeling, cnt]) => ({ feeling, count: cnt }));

    const avgCec = Number((cecSum / count).toFixed(1));
    const avgClarity = Number((claritySum / count).toFixed(1));
    const avgEmotion = Number((emotionSum / count).toFixed(1));
    const avgConf = Number((confSum / count).toFixed(1));

    return {
      avgCec,
      avgCecClass: classifyCecScore(Math.round(avgCec), lang),
      avgClarity,
      avgEmotion,
      avgConf,
      minCec: dreams.length > 0 ? minCec : 0,
      maxCec: dreams.length > 0 ? maxCec : 0,
      reviewedCount,
      pendingCount,
      sortedSymbols,
      repeatedSymbolsCount,
      sortedFeelings,
      firstDate: dates[0] ?? "",
      lastDate: dates[dates.length - 1] ?? "",
    };
  }, [dreams, lang, todayStr]);

  const clarityOpts = getClarityOptions(lang);
  const emotionOpts = getEmotionOptions(lang);
  const confirmationOpts = getConfirmationOptions(lang);

  async function handleCopyGroupSynthesis() {
    const lines = [
      t("group.shareGroupHeading", {
        name: groupName,
        count: dreams.length,
      }),
      metrics.firstDate
        ? metrics.firstDate === metrics.lastDate
          ? t("group.reviewMetaSingleDate", {
              date: formatDreamDate(metrics.firstDate),
            })
          : t("group.reviewMetaSpan", {
              from: formatDreamDate(metrics.firstDate),
              to: formatDreamDate(metrics.lastDate),
            })
        : null,
      `${t("group.reviewKpiAvgCec")}: ${metrics.avgCec}/15 (${metrics.avgCecClass.title})`,
      metrics.sortedSymbols.length > 0
        ? t("card.shareSymbolsLine", {
            symbols: metrics.sortedSymbols
              .map((s) => `${s.symbol} (${s.count}x)`)
              .join(", "),
          })
        : null,
      "",
      ...orderedDreams.flatMap((d, idx) => [
        `--- ${idx + 1}. ${d.title} (${formatDreamDate(d.dreamDate)}) — CEC ${d.cecTotal}/15 ---`,
        d.narrative,
        d.personalInterpretation
          ? `${t("card.personalInterpretation")} ${d.personalInterpretation}`
          : null,
        d.virtueConnection
          ? `${t("card.virtue")} ${d.virtueConnection}`
          : null,
        d.sevenDayReview
          ? `${t("card.sevenDayReview")} ${d.sevenDayReview}`
          : null,
        "",
      ]),
      t("card.shareFooterNote"),
    ]
      .filter((line) => line !== null)
      .join("\n");

    try {
      await navigator.clipboard.writeText(lines);
      playSfx("copy");
      setCopiedGroup(true);
      setTimeout(() => setCopiedGroup(false), 2500);
    } catch {
      setCopiedGroup(false);
    }
  }

  async function handleApplyBatchReview(e: React.FormEvent) {
    e.preventDefault();
    if (!batchNote.trim() && batchConf === null) return;

    const dreamIds = dreams
      .map((d) => d.id)
      .filter((id): id is number => id !== undefined);
    if (dreamIds.length === 0) return;

    setSavingBatch(true);
    try {
      const beforeDreams = await db.dreams.toArray();
      const beforeStats = computeGamificationStats(beforeDreams, todayStr);

      await applyGroupBatchReview(dreamIds, batchNote, batchConf);

      const afterDreams = await db.dreams.toArray();
      const afterStats = computeGamificationStats(afterDreams, todayStr);
      const deltaXp = Math.max(0, afterStats.rawXp - beforeStats.rawXp);

      setBatchNote("");
      setBatchConf(null);
      onBatchReviewed?.(groupName, deltaXp);
    } finally {
      setSavingBatch(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* 1. Cabeçalho do Grupo & Índice dos Registros Incluídos */}
      <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <CardCrestWatermark />
        <div className="relative z-10 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                <Library className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t("group.reviewKicker")}</span>
              </span>
              <h2 className="tier-foil-title text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
                {groupName}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold text-blue-700 dark:bg-blue-950/70 dark:text-sky-300">
                  {t("group.reviewMetaCount", {
                    count: formatNumber(dreams.length),
                  })}
                </span>
                {metrics.firstDate && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    {metrics.firstDate === metrics.lastDate
                      ? t("group.reviewMetaSingleDate", {
                          date: formatDreamDate(metrics.firstDate),
                        })
                      : t("group.reviewMetaSpan", {
                          from: formatDreamDate(metrics.firstDate),
                          to: formatDreamDate(metrics.lastDate),
                        })}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  playSfx("tab");
                  onBackToIndividual();
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t("group.reviewBackIndividual")}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx("tab");
                  onManageGroup();
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t("group.manageMembersBtn")}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyGroupSynthesis}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {copiedGroup ? (
                  <>
                    <Check
                      className="h-3.5 w-3.5 text-emerald-500"
                      aria-hidden="true"
                    />
                    <span>{t("group.reviewCopiedBtn")}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t("group.reviewCopyBtn")}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx("clique");
                  onExitGroup();
                }}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t("group.clearGroupBtn")}</span>
              </button>
            </div>
          </div>

          {/* Índice clicável de todos os registros incluídos */}
          <div className="camis-subcard rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
              {t("group.reviewIndexLabel")}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {orderedDreams.map((d, idx) => (
                <button
                  key={d.id ?? `${d.dreamDate}-${idx}`}
                  type="button"
                  onClick={() => {
                    playSfx("clique");
                    if (d.id !== undefined) {
                      document
                        .getElementById(`group-entry-${d.id}`)
                        ?.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        });
                    }
                  }}
                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200/90 transition hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-800"
                >
                  <span className="font-display-num text-[11px] text-blue-600 dark:text-sky-400">
                    {idx + 1}.
                  </span>
                  <span className="max-w-[180px] truncate">{d.title}</span>
                  <span className="text-[11px] text-slate-400">
                    · {formatDreamDate(d.dreamDate)} · {d.cecTotal}/15
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Visão Geral & Convergências do Conjunto */}
      <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <CardCrestWatermark />
        <div className="relative z-10 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles
              className="h-4 w-4 text-blue-600 dark:text-sky-400"
              aria-hidden="true"
            />
            <h3 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white">
              {t("group.reviewConvergenceTitle")}
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="camis-subcard rounded-2xl border border-blue-100 bg-blue-50/60 p-3 dark:border-sky-500/20 dark:bg-slate-950/70">
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                {t("group.reviewKpiAvgCec")}
              </p>
              <p className="mt-1 font-display-num text-lg font-extrabold text-blue-700 dark:text-sky-300">
                {metrics.avgCec}/15
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                {metrics.avgCecClass.title} ·{" "}
                {t("group.reviewKpiRangeSub", {
                  min: metrics.minCec,
                  max: metrics.maxCec,
                })}
              </p>
            </div>

            <div className="camis-subcard rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                {t("group.reviewKpiPillars")}
              </p>
              <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                {t("group.reviewKpiPillarsVal", {
                  c: metrics.avgClarity,
                  e: metrics.avgEmotion,
                  conf: metrics.avgConf,
                })}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {t("group.reviewKpiPillarsSub")}
              </p>
            </div>

            <div className="camis-subcard rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                {t("group.reviewKpiStatus")}
              </p>
              <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                {t("group.reviewKpiStatusVal", {
                  done: metrics.reviewedCount,
                  total: dreams.length,
                })}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {t("group.reviewKpiStatusSub", {
                  pending: metrics.pendingCount,
                })}
              </p>
            </div>

            <div className="camis-subcard rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                {t("group.reviewKpiSymbols")}
              </p>
              <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                {t("group.reviewKpiSymbolsVal", {
                  total: metrics.sortedSymbols.length,
                })}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {t("group.reviewKpiSymbolsSub", {
                  shared: metrics.repeatedSymbolsCount,
                })}
              </p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="camis-subcard rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                {t("group.reviewSharedSymbols")}
              </p>
              {metrics.sortedSymbols.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  {t("group.reviewNoSymbols")}
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {metrics.sortedSymbols.map((item) => (
                    <span
                      key={item.symbol}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                        item.count >= 2
                          ? "bg-blue-600 text-white dark:bg-sky-400 dark:text-slate-950"
                          : "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-sky-300"
                      }`}
                    >
                      <span>#{item.symbol}</span>
                      <span className="text-[10px] opacity-85">
                        ×{item.count}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="camis-subcard rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                {t("group.reviewSharedFeelings")}
              </p>
              {metrics.sortedFeelings.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  {t("dash.patternsFeelingsEmpty")}
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {metrics.sortedFeelings.map((item) => (
                    <span
                      key={item.feeling}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200/80 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
                    >
                      <span>{translateSuggestionTag(item.feeling, lang)}</span>
                      <span className="text-[10px] text-slate-400">
                        ×{item.count}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Leitura Completa do Conjunto (Todos os registros abertos em sequência) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-sky-300">
            {t("group.reviewTimelineTitle", {
              count: formatNumber(orderedDreams.length),
            })}
          </h3>

          <div className="inline-flex rounded-full bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                playSfx("chip");
                setSortOrder("chrono");
              }}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                sortOrder === "chrono"
                  ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-sky-300"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              {t("group.reviewOrderChrono")}
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx("chip");
                setSortOrder("recent");
              }}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                sortOrder === "recent"
                  ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-sky-300"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              {t("group.reviewOrderRecent")}
            </button>
          </div>
        </div>

        {orderedDreams.map((dream, idx) => {
          const cls = classifyCecScore(dream.cecTotal, lang);
          const clarityOpt = clarityOpts.find((o) => o.value === dream.clarity);
          const emotionOpt = emotionOpts.find((o) => o.value === dream.emotion);
          const confOpt = confirmationOpts.find(
            (o) => o.value === dream.confirmation
          );
          const wakeItems = [
            ...(dream.wakeFeelings ?? []).map((f) =>
              translateSuggestionTag(f, lang)
            ),
            ...(dream.wakeCustom?.trim() ? [dream.wakeCustom.trim()] : []),
          ];
          const markerItems = [
            ...(dream.notableMarkers ?? []).map((m) =>
              translateSuggestionTag(m, lang)
            ),
            ...(dream.notableCustom?.trim() ? [dream.notableCustom.trim()] : []),
          ];
          const valence =
            dream.emotionalValence === "positiva" ||
            dream.emotionalValence === "desafiadora"
              ? dream.emotionalValence
              : "neutra";

          return (
            <article
              key={dream.id ?? `${dream.dreamDate}-${idx}`}
              id={dream.id !== undefined ? `group-entry-${dream.id}` : undefined}
              className="camis-surface-card scroll-mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
            >
              <CardCrestWatermark />
              <div className="relative z-10 space-y-3.5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {t("group.reviewItemPosition", {
                          index: idx + 1,
                          total: orderedDreams.length,
                          group: groupName,
                        })}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatDreamDate(dream.dreamDate)}
                      </span>
                      {dream.approxTime && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {dream.approxTime}
                        </span>
                      )}
                    </div>
                    <h4 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                      {dream.title}
                    </h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950/70 dark:text-sky-300">
                      <span className="font-display-num">{dream.cecTotal}</span>
                      <span>• {cls.title}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditDream(dream)}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t("group.reviewEditSingleBtn")}</span>
                    </button>
                  </div>
                </div>

                {/* Narrativa completa */}
                <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {dream.narrative}
                </p>

                {(dream.symbols ?? []).length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {(dream.symbols ?? []).map((sym) => (
                      <span
                        key={sym}
                        className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-sky-300"
                      >
                        #{sym}
                      </span>
                    ))}
                  </div>
                )}

                {/* Pilares CEC */}
                <div className="camis-subcard rounded-2xl border border-blue-100 bg-blue-50/50 p-3.5 dark:border-sky-500/20 dark:bg-slate-950/60">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-blue-800 dark:text-sky-300">
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t("card.secCecTitle")}</span>
                  </div>
                  <div className="mt-2 grid gap-2 text-xs sm:grid-cols-3">
                    <div className="rounded-xl bg-white/90 p-2.5 dark:bg-slate-900/80">
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        {t("card.pillarClarity")}: {dream.clarity}/5
                      </span>
                      {clarityOpt && (
                        <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                          {clarityOpt.label}
                        </p>
                      )}
                    </div>
                    <div className="rounded-xl bg-white/90 p-2.5 dark:bg-slate-900/80">
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        {t("card.pillarEmotion")}: {dream.emotion}/5
                      </span>
                      <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                        {emotionOpt?.label} · {t(`card.tone_${valence}`)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/90 p-2.5 dark:bg-slate-900/80">
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        {t("card.pillarConfirmation")}: {dream.confirmation}/5
                      </span>
                      {confOpt && (
                        <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                          {confOpt.label}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Despertar & Marcantes (se houver) */}
                {(wakeItems.length > 0 || markerItems.length > 0) && (
                  <div className="camis-subcard flex flex-wrap gap-x-4 gap-y-2 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950/60">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                      <Sun
                        className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400"
                        aria-hidden="true"
                      />
                      <span>{t("card.secEmotionContextTitle")}:</span>
                    </div>
                    {wakeItems.length > 0 && (
                      <span className="text-slate-600 dark:text-slate-300">
                        <strong>{t("card.wakeFeelings")}</strong>{" "}
                        {wakeItems.join(", ")}
                      </span>
                    )}
                    {markerItems.length > 0 && (
                      <span className="text-slate-600 dark:text-slate-300">
                        <strong>{t("card.notableMarkers")}</strong>{" "}
                        {markerItems.join(", ")}
                      </span>
                    )}
                  </div>
                )}

                {/* Reflexão & Bússola dos 3 Cs separadas */}
                {(dream.personalInterpretation?.trim() ||
                  dream.dayReverberation?.trim() ||
                  dream.virtueConnection?.trim() ||
                  dream.ethicalAction?.trim()) && (
                  <div className="grid gap-3 md:grid-cols-2">
                    {(dream.personalInterpretation?.trim() ||
                      dream.dayReverberation?.trim()) && (
                      <div className="camis-subcard space-y-1.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950/60">
                        <p className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
                          <Heart
                            className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400"
                            aria-hidden="true"
                          />
                          <span>{t("card.secReflectionTitle")}</span>
                        </p>
                        {dream.personalInterpretation?.trim() && (
                          <p className="whitespace-pre-line break-words text-slate-700 dark:text-slate-300">
                            <strong>{t("card.personalInterpretation")}</strong>{" "}
                            {dream.personalInterpretation}
                          </p>
                        )}
                        {dream.dayReverberation?.trim() && (
                          <p className="whitespace-pre-line break-words text-slate-700 dark:text-slate-300">
                            <strong>{t("card.dayReverberation")}</strong>{" "}
                            {dream.dayReverberation}
                          </p>
                        )}
                      </div>
                    )}

                    {(dream.virtueConnection?.trim() ||
                      dream.ethicalAction?.trim()) && (
                      <div className="camis-subcard space-y-1.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950/60">
                        <p className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
                          <Compass
                            className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400"
                            aria-hidden="true"
                          />
                          <span>{t("card.secCompassTitle")}</span>
                        </p>
                        {dream.virtueConnection?.trim() && (
                          <p className="break-words text-slate-700 dark:text-slate-300">
                            <strong>{t("card.virtue")}</strong>{" "}
                            {dream.virtueConnection}
                          </p>
                        )}
                        {dream.ethicalAction?.trim() && (
                          <p className="break-words text-slate-700 dark:text-slate-300">
                            <strong>{t("card.ethicalAction")}</strong>{" "}
                            {dream.ethicalAction}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {dream.sevenDayReview?.trim() && (
                  <div className="camis-subcard rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-3.5 text-xs text-slate-700 dark:border-emerald-500/25 dark:bg-emerald-950/30 dark:text-slate-200">
                    <p className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                      <History className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t("card.sevenDayReview")}</span>
                    </p>
                    <p className="mt-1 whitespace-pre-line break-words">
                      {dream.sevenDayReview}
                    </p>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* 4. Revisão Conjunta Opcional do Grupo */}
      <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <CardCrestWatermark />
        <form
          onSubmit={handleApplyBatchReview}
          className="relative z-10 space-y-4"
        >
          <div>
            <h3 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white">
              {t("group.batchTitle")}
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {t("group.batchSub")}
            </p>
          </div>

          <div>
            <label
              htmlFor="group-batch-note"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t("group.batchNoteLabel")}
            </label>
            <textarea
              id="group-batch-note"
              rows={3}
              value={batchNote}
              onChange={(e) => setBatchNote(e.target.value)}
              placeholder={t("group.batchNotePlaceholder")}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t("group.batchConfLabel")}
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  playSfx("chip");
                  setBatchConf(null);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  batchConf === null
                    ? "bg-slate-900 text-white dark:bg-sky-400 dark:text-slate-950"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {t("group.batchConfKeep")}
              </button>
              {confirmationOpts.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    playSfx("chip");
                    setBatchConf(opt.value);
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    batchConf === opt.value
                      ? "bg-blue-600 text-white dark:bg-blue-500"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {opt.value} · {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={savingBatch || (!batchNote.trim() && batchConf === null)}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50 sm:w-auto dark:bg-blue-500 dark:hover:bg-blue-400"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>
              {t("group.batchSaveBtn", {
                count: formatNumber(dreams.length),
              })}
            </span>
          </button>
        </form>
      </section>
    </div>
  );
}
