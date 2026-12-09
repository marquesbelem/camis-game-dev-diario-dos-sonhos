"use client";

import { useState } from "react";
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Edit3,
  Heart,
  History,
  Layers,
  Library,
  Plus,
  Share2,
  Sun,
  Trash2,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import {
  classifyCecScore,
  getClarityOptions,
  getConfirmationOptions,
  getEmotionOptions,
  translateSuggestionTag,
} from "@/lib/cec-scale";
import { isPendingSevenDayReview } from "@/lib/gamification";
import { playSfx } from "@/lib/sound-effects";
import type { DreamEntry } from "@/lib/types";
import { useTodayDateString } from "@/lib/use-today";
import { CardCrestWatermark } from "./VisualProgressionLayer";

interface DreamCardProps {
  dream: DreamEntry;
  onEdit: (dream: DreamEntry) => void;
  onDelete: (id: number) => void;
  existingGroups?: string[];
  onOpenGroup?: (groupName: string) => void;
  onAssignGroup?: (dreamId: number, groupName: string) => void;
}

function formatIsoDate(
  iso: string | undefined,
  locale: "pt-BR" | "en-US"
): string | null {
  if (!iso) return null;
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return null;
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(dt);
}

export function DreamCard({
  dream,
  onEdit,
  onDelete,
  existingGroups = [],
  onOpenGroup,
  onAssignGroup,
}: DreamCardProps) {
  const { lang, locale, t, formatDreamDate } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showGroupPicker, setShowGroupPicker] = useState(false);
  const [customGroupInput, setCustomGroupInput] = useState("");
  const todayStr = useTodayDateString();

  const classification = classifyCecScore(dream.cecTotal, lang);
  const pendingReview = isPendingSevenDayReview(dream, todayStr);
  const formattedDate = formatDreamDate(dream.dreamDate);
  const detailsPanelId = `dream-details-${dream.id ?? "item"}`;

  const clarityOpt = getClarityOptions(lang).find(
    (o) => o.value === dream.clarity
  );
  const emotionOpt = getEmotionOptions(lang).find(
    (o) => o.value === dream.emotion
  );
  const confirmationOpt = getConfirmationOptions(lang).find(
    (o) => o.value === dream.confirmation
  );

  const wakeItems = [
    ...(dream.wakeFeelings ?? []).map((f) => translateSuggestionTag(f, lang)),
    ...(dream.wakeCustom?.trim() ? [dream.wakeCustom.trim()] : []),
  ];
  const markerItems = [
    ...(dream.notableMarkers ?? []).map((m) => translateSuggestionTag(m, lang)),
    ...(dream.notableCustom?.trim() ? [dream.notableCustom.trim()] : []),
  ];
  const preSleepItems = [
    ...(dream.preSleepStates ?? []).map((s) => translateSuggestionTag(s, lang)),
    ...(dream.preSleepCustom?.trim() ? [dream.preSleepCustom.trim()] : []),
  ];

  const valence =
    dream.emotionalValence === "positiva" ||
    dream.emotionalValence === "desafiadora"
      ? dream.emotionalValence
      : "neutra";

  const valenceClasses =
    valence === "positiva"
      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
      : valence === "desafiadora"
        ? "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
        : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";

  const entryXp =
    30 +
    ((dream.symbols?.length ?? 0) > 0 || Boolean(dream.virtueConnection?.trim())
      ? 15
      : 0) +
    (Boolean(dream.reviewedAt) || dream.confirmation > 0 ? 25 : 0);

  const createdDateLabel = formatIsoDate(dream.createdAt, locale);
  const updatedDateLabel = formatIsoDate(dream.updatedAt, locale);
  const reviewedDateLabel = formatIsoDate(dream.reviewedAt, locale);
  const isReviewed = Boolean(
    dream.reviewedAt || dream.sevenDayReview?.trim() || dream.confirmation > 0
  );

  const hasSleepContext = Boolean(
    dream.sleepLocation?.trim() ||
      dream.approxTime?.trim() ||
      preSleepItems.length > 0
  );
  const hasExtraWakingOrContext =
    wakeItems.length > 0 || markerItems.length > 0 || hasSleepContext;

  const hasReflection = Boolean(
    dream.personalInterpretation?.trim() || dream.dayReverberation?.trim()
  );
  const hasCompass = Boolean(
    dream.virtueConnection?.trim() || dream.ethicalAction?.trim()
  );

  const badgeColors =
    classification.category === "espiritual"
      ? "bg-blue-600 text-white dark:bg-sky-400 dark:text-slate-950"
      : classification.category === "observacao"
        ? "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300"
        : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";

  function toggleDetails() {
    playSfx("tab");
    setExpanded((prev) => !prev);
  }

  async function handleCopyEthicalSummary() {
    const lines = [
      t("card.shareHeading", { date: formattedDate }),
      t("card.shareTitleLine", { title: dream.title }),
      t("card.shareCecLine", {
        total: dream.cecTotal,
        classification: classification.title,
        c: dream.clarity,
        e: dream.emotion,
        conf: dream.confirmation,
      }),
      (dream.symbols ?? []).length > 0
        ? t("card.shareSymbolsLine", {
            symbols: (dream.symbols ?? []).join(", "),
          })
        : null,
      markerItems.length > 0
        ? t("card.shareMarkersLine", {
            markers: markerItems.join(", "),
          })
        : null,
      t("card.shareNarrativeLine", { narrative: dream.narrative }),
      dream.personalInterpretation
        ? t("card.shareInterpretationLine", {
            interpretation: dream.personalInterpretation,
          })
        : null,
      "",
      t("card.shareFooterNote"),
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await navigator.clipboard.writeText(lines);
      playSfx("copy");
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      setCopiedSummary(false);
    }
  }

  const cecPillars = [
    {
      key: "clarity",
      title: t("card.pillarClarity"),
      score: dream.clarity,
      label: clarityOpt?.label,
      description: clarityOpt?.description,
    },
    {
      key: "emotion",
      title: t("card.pillarEmotion"),
      score: dream.emotion,
      label: emotionOpt?.label,
      description: emotionOpt?.description,
    },
    {
      key: "confirmation",
      title: t("card.pillarConfirmation"),
      score: dream.confirmation,
      label: confirmationOpt?.label,
      description: confirmationOpt?.description,
    },
  ] as const;

  return (
    <article className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition dark:border-slate-800 dark:bg-slate-900">
      <CardCrestWatermark />
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 font-medium">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {formattedDate}
            </span>
            {dream.approxTime && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {dream.approxTime}
              </span>
            )}
            {pendingReview && (
              <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800 dark:bg-sky-500/20 dark:text-sky-300">
                {t("card.pendingReview")}
              </span>
            )}
            {!pendingReview &&
              Boolean(dream.reviewedAt || dream.sevenDayReview?.trim()) && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {t("card.reviewedBadge")}
                </span>
              )}
            {dream.groupName?.trim() && (
              <button
                type="button"
                title={t("group.cardOpenGroupTitle")}
                onClick={() => {
                  playSfx("tab");
                  onOpenGroup?.(dream.groupName!.trim());
                }}
                className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/50"
              >
                <Library className="h-3 w-3" aria-hidden="true" />
                <span>{dream.groupName.trim()}</span>
              </button>
            )}
          </div>
          <h3 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white sm:text-lg">
            <button
              type="button"
              onClick={toggleDetails}
              aria-expanded={expanded}
              aria-controls={detailsPanelId}
              className="text-left transition hover:opacity-85"
            >
              {dream.title}
            </button>
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${badgeColors}`}
          >
            <span className="font-display-num text-xs">{dream.cecTotal}</span>
            <span>• {classification.title}</span>
          </span>
        </div>
      </div>

      {/* Sub-notas CEC compactas (visíveis no resumo recolhido) */}
      {!expanded && (
        <div className="relative z-10 mt-3 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
            {t("card.clarityChip", { n: dream.clarity })}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
            {t("card.emotionChip", { n: dream.emotion })}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
            {t("card.confirmationChip", { n: dream.confirmation })}
          </span>
        </div>
      )}

      <p
        className={`relative z-10 mt-3 break-words text-sm leading-relaxed text-slate-700 dark:text-slate-300 ${
          expanded ? "whitespace-pre-line" : "line-clamp-3"
        }`}
      >
        {dream.narrative}
      </p>

      {(dream.symbols ?? []).length > 0 && (
        <div className="relative z-10 mt-3 flex flex-wrap gap-1.5">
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

      {/* Detalhes expandidos e organizados */}
      {expanded && (
        <div
          id={detailsPanelId}
          className="relative z-10 mt-4 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800"
        >
          {/* 1. Leitura da Escala CEC */}
          <section
            aria-label={t("card.secCecTitle")}
            className="camis-subcard rounded-2xl border border-blue-100 bg-blue-50/50 p-4 dark:border-sky-500/20 dark:bg-slate-950/70"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers
                  className="h-4 w-4 text-blue-600 dark:text-sky-400"
                  aria-hidden="true"
                />
                <h4 className="text-xs font-extrabold uppercase tracking-wide text-blue-800 dark:text-sky-300">
                  {t("card.secCecTitle")}
                </h4>
              </div>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-blue-700 ring-1 ring-blue-200/80 dark:bg-slate-900 dark:text-sky-300 dark:ring-sky-500/30">
                {t("card.cecRangePill", { range: classification.rangeLabel })}
              </span>
            </div>

            <p className="mt-2 text-xs font-medium leading-relaxed text-slate-700 dark:text-slate-200">
              {classification.summary}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {classification.guidance}
            </p>

            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              {cecPillars.map((pillar) => (
                <div
                  key={pillar.key}
                  className="rounded-2xl border border-white/80 bg-white/90 p-3 dark:border-slate-800 dark:bg-slate-900/85"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                      {pillar.title}
                    </span>
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-extrabold text-blue-700 dark:bg-blue-950/70 dark:text-sky-300">
                      {t("card.scoreOfFive", { n: pillar.score })}
                    </span>
                  </div>
                  {pillar.label && (
                    <p className="mt-1 text-xs font-bold text-blue-700 dark:text-sky-300">
                      {pillar.label}
                    </p>
                  )}
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-blue-600 dark:bg-sky-400"
                      style={{ width: `${(pillar.score / 5) * 100}%` }}
                    />
                  </div>
                  {pillar.description && (
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                      {pillar.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* 2. Emoção, Despertar & Contexto do Sono */}
          <section
            aria-label={t("card.secEmotionContextTitle")}
            className="camis-subcard rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/70"
          >
            <div className="flex items-center gap-2">
              <Sun
                className="h-4 w-4 text-blue-600 dark:text-sky-400"
                aria-hidden="true"
              />
              <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-800 dark:text-slate-100">
                {t("card.secEmotionContextTitle")}
              </h4>
            </div>

            <div className="mt-2.5 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {t("card.emotionalToneLabel")}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${valenceClasses}`}
                >
                  {t(`card.tone_${valence}`)}
                </span>
              </div>

              {wakeItems.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {t("card.wakeFeelings")}
                  </span>
                  {wakeItems.map((item) => (
                    <span
                      key={item}
                      className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200/80 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              )}

              {markerItems.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {t("card.notableMarkers")}
                  </span>
                  {markerItems.map((item) => (
                    <span
                      key={item}
                      className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-sky-800 ring-1 ring-sky-200/80 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-500/30"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              )}

              {hasSleepContext && (
                <div className="space-y-1.5 border-t border-slate-200/70 pt-2 dark:border-slate-800">
                  {(dream.sleepLocation?.trim() ||
                    dream.approxTime?.trim()) && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600 dark:text-slate-300">
                      {dream.sleepLocation?.trim() && (
                        <span>
                          <strong className="text-slate-700 dark:text-slate-200">
                            {t("card.sleepLocationLabel")}
                          </strong>{" "}
                          {dream.sleepLocation}
                        </span>
                      )}
                      {dream.approxTime?.trim() && (
                        <span>
                          <strong className="text-slate-700 dark:text-slate-200">
                            {t("card.approxTimeLabel")}
                          </strong>{" "}
                          {dream.approxTime}
                        </span>
                      )}
                    </div>
                  )}

                  {preSleepItems.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {t("card.preSleepLabel")}
                      </span>
                      {preSleepItems.map((item) => (
                        <span
                          key={item}
                          className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200/80 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {!hasExtraWakingOrContext && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t("card.noExtraWakingNote")}
                </p>
              )}
            </div>
          </section>

          {/* 3. Reflexão Pessoal vs. Bússola dos 3 Cs */}
          <div className="grid gap-3 md:grid-cols-2">
            {/* Subcard 3A: Reflexão Pessoal */}
            <section
              aria-label={t("card.secReflectionTitle")}
              className="camis-subcard flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/70"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Heart
                      className="h-4 w-4 text-sky-600 dark:text-sky-400"
                      aria-hidden="true"
                    />
                    <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-800 dark:text-slate-100">
                      {t("card.secReflectionTitle")}
                    </h4>
                  </div>
                  <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                    {t("card.secReflectionBadge")}
                  </span>
                </div>

                {hasReflection ? (
                  <div className="space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {dream.personalInterpretation?.trim() && (
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-100">
                          {t("card.personalInterpretation")}
                        </p>
                        <p className="mt-0.5 whitespace-pre-line break-words">
                          {dream.personalInterpretation}
                        </p>
                      </div>
                    )}
                    {dream.dayReverberation?.trim() && (
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-100">
                          {t("card.dayReverberation")}
                        </p>
                        <p className="mt-0.5 whitespace-pre-line break-words">
                          {dream.dayReverberation}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {t("card.emptyReflection")}
                  </p>
                )}
              </div>

              {!hasReflection && (
                <button
                  type="button"
                  onClick={() => onEdit(dream)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 self-start rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("card.addReflectionBtn")}</span>
                </button>
              )}
            </section>

            {/* Subcard 3B: Bússola dos 3 Cs */}
            <section
              aria-label={t("card.secCompassTitle")}
              className="camis-subcard flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/70"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Compass
                      className="h-4 w-4 text-blue-600 dark:text-sky-400"
                      aria-hidden="true"
                    />
                    <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-800 dark:text-slate-100">
                      {t("card.secCompassTitle")}
                    </h4>
                  </div>
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/70 dark:text-sky-300">
                    {t("card.secCompassBadge")}
                  </span>
                </div>

                {hasCompass ? (
                  <div className="space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {dream.virtueConnection?.trim() && (
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-100">
                          {t("card.virtue")}
                        </p>
                        <p className="mt-0.5 break-words">
                          {dream.virtueConnection}
                        </p>
                      </div>
                    )}
                    {dream.ethicalAction?.trim() && (
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-100">
                          {t("card.ethicalAction")}
                        </p>
                        <p className="mt-0.5 break-words">
                          {dream.ethicalAction}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {t("card.emptyCompass")}
                  </p>
                )}
              </div>

              {!hasCompass && (
                <button
                  type="button"
                  onClick={() => onEdit(dream)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 self-start rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("card.addCompassBtn")}</span>
                </button>
              )}
            </section>
          </div>

          {/* 4. Revisão de 3 a 7 Dias & Histórico do Registro */}
          <section
            aria-label={t("card.secReviewTitle")}
            className="camis-subcard rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/70"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History
                  className="h-4 w-4 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
                <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-800 dark:text-slate-100">
                  {t("card.secReviewTitle")}
                </h4>
              </div>

              {isReviewed ? (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {reviewedDateLabel
                    ? t("card.reviewStatusDone", { date: reviewedDateLabel })
                    : t("card.reviewStatusDoneNoDate")}
                </span>
              ) : pendingReview ? (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                  {t("card.reviewStatusPending")}
                </span>
              ) : (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {t("card.reviewStatusEarly")}
                </span>
              )}
            </div>

            <div className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {dream.sevenDayReview?.trim() ? (
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                    {t("card.sevenDayReview")}
                  </p>
                  <p className="mt-0.5 whitespace-pre-line break-words">
                    {dream.sevenDayReview}
                  </p>
                </div>
              ) : pendingReview ? (
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-slate-600 dark:text-slate-400">
                    {t("card.reviewPendingHint")}
                  </p>
                  <button
                    type="button"
                    onClick={() => onEdit(dream)}
                    className="inline-flex min-h-[34px] shrink-0 items-center justify-center self-start rounded-full bg-blue-600 px-4 py-1.5 text-[11px] font-bold text-white transition hover:bg-blue-700 sm:self-center dark:bg-sky-400 dark:text-slate-950"
                  >
                    {t("card.reviewNowBtn")}
                  </button>
                </div>
              ) : !isReviewed ? (
                <p className="text-slate-500 dark:text-slate-400">
                  {t("card.reviewEarlyHint")}
                </p>
              ) : null}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-slate-200/70 pt-2.5 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-bold text-blue-700 dark:bg-blue-950/70 dark:text-sky-300">
                {t("card.metaEntryXp", { xp: entryXp })}
              </span>
              {createdDateLabel && (
                <span>{t("card.metaCreated", { date: createdDateLabel })}</span>
              )}
              {updatedDateLabel && updatedDateLabel !== createdDateLabel && (
                <span>
                  • {t("card.metaUpdated", { date: updatedDateLabel })}
                </span>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Seletor rápido de grupo */}
      {showGroupPicker && dream.id !== undefined && onAssignGroup && (
        <div className="camis-subcard relative z-10 mt-4 space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/70">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
              {t("group.cardPickerTitle")}
            </span>
            {dream.groupName?.trim() && (
              <button
                type="button"
                onClick={() => {
                  playSfx("chip");
                  onAssignGroup(dream.id!, "");
                  setShowGroupPicker(false);
                }}
                className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300"
              >
                {t("group.cardRemoveBtn")}
              </button>
            )}
          </div>

          {existingGroups.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {existingGroups.map((grp) => {
                const isCurrent = dream.groupName?.trim() === grp;
                return (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => {
                      playSfx("chip");
                      onAssignGroup(dream.id!, isCurrent ? "" : grp);
                      setShowGroupPicker(false);
                    }}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      isCurrent
                        ? "bg-blue-600 text-white dark:bg-sky-400 dark:text-slate-950"
                        : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
                    }`}
                  >
                    {grp}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={customGroupInput}
              onChange={(e) => setCustomGroupInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && customGroupInput.trim()) {
                  e.preventDefault();
                  playSfx("save");
                  onAssignGroup(dream.id!, customGroupInput.trim());
                  setCustomGroupInput("");
                  setShowGroupPicker(false);
                }
              }}
              placeholder={t("group.cardNewPlaceholder")}
              className="min-h-[36px] flex-1 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="button"
              disabled={!customGroupInput.trim()}
              onClick={() => {
                if (!customGroupInput.trim()) return;
                playSfx("save");
                onAssignGroup(dream.id!, customGroupInput.trim());
                setCustomGroupInput("");
                setShowGroupPicker(false);
              }}
              className="min-h-[36px] rounded-full bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-45 dark:bg-sky-400 dark:text-slate-950"
            >
              {t("group.cardApplyBtn")}
            </button>
          </div>
        </div>
      )}

      {/* Ações */}
      <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <button
          type="button"
          onClick={toggleDetails}
          aria-expanded={expanded}
          aria-controls={detailsPanelId}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 dark:text-sky-400 dark:hover:bg-slate-800"
        >
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>
            {expanded ? t("card.collapseDetails") : t("card.expandDetails")}
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {dream.id !== undefined && onAssignGroup && (
            <button
              type="button"
              aria-expanded={showGroupPicker}
              onClick={() => {
                playSfx("tab");
                setShowGroupPicker((prev) => !prev);
              }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                showGroupPicker
                  ? "border-blue-400 bg-blue-50 text-blue-700 dark:border-sky-400 dark:bg-blue-950/60 dark:text-sky-300"
                  : "border-slate-200 text-slate-600 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              <Library className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("group.cardAssignBtn")}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopyEthicalSummary}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300"
            title={t("card.shareTitle")}
          >
            {copiedSummary ? (
              <>
                <Check
                  className="h-3.5 w-3.5 text-emerald-500"
                  aria-hidden="true"
                />
                <span>{t("card.copiedSummary")}</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t("card.share")}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onEdit(dream)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 dark:bg-blue-950/70 dark:text-sky-300 dark:hover:bg-blue-900/60"
          >
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{pendingReview ? t("card.reviewCec") : t("card.edit")}</span>
          </button>

          {dream.id !== undefined &&
            (confirmDelete ? (
              <button
                type="button"
                onClick={() => onDelete(dream.id!)}
                className="min-h-[36px] rounded-full bg-rose-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-rose-700"
              >
                {t("card.confirmDelete")}
              </button>
            ) : (
              <button
                type="button"
                aria-label={t("card.deleteAria")}
                onClick={() => setConfirmDelete(true)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ))}
        </div>
      </div>
    </article>
  );
}
