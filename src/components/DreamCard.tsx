"use client";

import { useState } from "react";
import {
  Calendar,
  Check,
  Clock,
  Edit3,
  Share2,
  Trash2,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { classifyCecScore, translateSuggestionTag } from "@/lib/cec-scale";
import { isPendingSevenDayReview } from "@/lib/gamification";
import { playSfx } from "@/lib/sound-effects";
import type { DreamEntry } from "@/lib/types";
import { useTodayDateString } from "@/lib/use-today";
import { CardCrestWatermark } from "./VisualProgressionLayer";

interface DreamCardProps {
  dream: DreamEntry;
  onEdit: (dream: DreamEntry) => void;
  onDelete: (id: number) => void;
}

export function DreamCard({ dream, onEdit, onDelete }: DreamCardProps) {
  const { lang, t, formatDreamDate } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const todayStr = useTodayDateString();

  const classification = classifyCecScore(dream.cecTotal, lang);
  const pendingReview = isPendingSevenDayReview(dream, todayStr);
  const formattedDate = formatDreamDate(dream.dreamDate);

  const badgeColors =
    classification.category === "espiritual"
      ? "bg-blue-600 text-white dark:bg-sky-400 dark:text-slate-950"
      : classification.category === "observacao"
        ? "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300"
        : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";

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
      dream.symbols.length > 0
        ? t("card.shareSymbolsLine", { symbols: dream.symbols.join(", ") })
        : null,
      dream.notableMarkers.length > 0
        ? t("card.shareMarkersLine", {
            markers: dream.notableMarkers
              .map((m) => translateSuggestionTag(m, lang))
              .join(", "),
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

  return (
    <article className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition dark:border-slate-800 dark:bg-slate-900">
      <CardCrestWatermark />
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 font-medium">
              <Calendar className="h-3.5 w-3.5" />
              {formattedDate}
            </span>
            {dream.approxTime && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {dream.approxTime}
              </span>
            )}
            {pendingReview && (
              <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800 dark:bg-sky-500/20 dark:text-sky-300">
                {t("card.pendingReview")}
              </span>
            )}
          </div>
          <h3 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white sm:text-lg">
            {dream.title}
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

      {/* Sub-notas CEC */}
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

      <p
        className={`relative z-10 mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300 ${
          expanded ? "" : "line-clamp-3"
        }`}
      >
        {dream.narrative}
      </p>

      {dream.symbols.length > 0 && (
        <div className="relative z-10 mt-3 flex flex-wrap gap-1.5">
          {dream.symbols.map((sym) => (
            <span
              key={sym}
              className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-sky-300"
            >
              #{sym}
            </span>
          ))}
        </div>
      )}

      {expanded && (
        <div className="camis-subcard relative z-10 mt-4 space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50 p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-300">
          {dream.wakeFeelings.length > 0 && (
            <p>
              <strong>{t("card.wakeFeelings")}</strong>{" "}
              {dream.wakeFeelings
                .map((f) => translateSuggestionTag(f, lang))
                .join(", ")}
            </p>
          )}
          {dream.notableMarkers.length > 0 && (
            <p>
              <strong>{t("card.notableMarkers")}</strong>{" "}
              {dream.notableMarkers
                .map((m) => translateSuggestionTag(m, lang))
                .join(", ")}
            </p>
          )}
          {dream.virtueConnection && (
            <p>
              <strong>{t("card.virtue")}</strong> {dream.virtueConnection}
            </p>
          )}
          {dream.ethicalAction && (
            <p>
              <strong>{t("card.ethicalAction")}</strong> {dream.ethicalAction}
            </p>
          )}
          {dream.dayReverberation && (
            <p>
              <strong>{t("card.dayReverberation")}</strong>{" "}
              {dream.dayReverberation}
            </p>
          )}
          {dream.personalInterpretation && (
            <p>
              <strong>{t("card.personalInterpretation")}</strong>{" "}
              {dream.personalInterpretation}
            </p>
          )}
          {dream.sevenDayReview && (
            <p>
              <strong>{t("card.sevenDayReview")}</strong> {dream.sevenDayReview}
            </p>
          )}
        </div>
      )}

      {/* Ações */}
      <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="rounded-full px-3 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 dark:text-sky-400 dark:hover:bg-slate-800"
        >
          {expanded ? t("card.collapseDetails") : t("card.expandDetails")}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyEthicalSummary}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300"
            title={t("card.shareTitle")}
          >
            {copiedSummary ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                <span>{t("card.copiedSummary")}</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                <span>{t("card.share")}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onEdit(dream)}
            className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 dark:bg-blue-950/70 dark:text-sky-300 dark:hover:bg-blue-900/60"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>{pendingReview ? t("card.reviewCec") : t("card.edit")}</span>
          </button>

          {dream.id !== undefined &&
            (confirmDelete ? (
              <button
                type="button"
                onClick={() => onDelete(dream.id!)}
                className="rounded-full bg-rose-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-rose-700"
              >
                {t("card.confirmDelete")}
              </button>
            ) : (
              <button
                type="button"
                aria-label={t("card.deleteAria")}
                onClick={() => setConfirmDelete(true)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            ))}
        </div>
      </div>
    </article>
  );
}
