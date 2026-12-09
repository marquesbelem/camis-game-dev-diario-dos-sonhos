"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Heart,
  History,
  Layers,
  Library,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Tag,
  X,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import {
  NOTABLE_MARKER_SUGGESTIONS,
  PRE_SLEEP_SUGGESTIONS,
  WAKE_FEELING_SUGGESTIONS,
  calculateCecTotal,
  classifyCecScore,
  getClarityOptions,
  getConfirmationOptions,
  getEmotionOptions,
  translateSuggestionTag,
} from "@/lib/cec-scale";
import {
  createDreamEntry,
  db,
  registerSavedGroupName,
  updateDreamEntry,
} from "@/lib/db";
import { computeGamificationStats } from "@/lib/gamification";
import { playScaleStep, playSfx } from "@/lib/sound-effects";
import type {
  ClarityScore,
  ConfirmationScore,
  DreamEntry,
  EmotionScore,
  EmotionalValence,
} from "@/lib/types";
import { useTodayDateString } from "@/lib/use-today";
import { CardCrestWatermark } from "./VisualProgressionLayer";

export interface SaveCelebration {
  deltaXp?: number;
  origin?: { x: number; y: number };
  tierUp?: { prevTierIndex: number; nextTierIndex: number };
  leveledUpTo?: { level: number; titleKey: string };
  unlockedBadgeTitleKey?: string;
}

interface DreamFormProps {
  initialDream?: DreamEntry | null;
  existingGroups?: string[];
  onSaved: (
    savedId: number,
    isEdit: boolean,
    celebration?: SaveCelebration
  ) => void;
  onCancel?: () => void;
}

export function DreamForm({
  initialDream,
  existingGroups = [],
  onSaved,
  onCancel,
}: DreamFormProps) {
  const { lang, t } = useI18n();
  const isEdit = Boolean(initialDream?.id);
  const todayStr = useTodayDateString();
  const submitBtnRef = useRef<HTMLButtonElement | null>(null);

  const [dreamDate, setDreamDate] = useState(
    initialDream?.dreamDate || todayStr
  );
  const [approxTime, setApproxTime] = useState(initialDream?.approxTime || "");
  const [sleepLocation, setSleepLocation] = useState(
    initialDream?.sleepLocation || ""
  );
  const [preSleepStates, setPreSleepStates] = useState<string[]>(
    initialDream?.preSleepStates || []
  );
  const [preSleepCustom, setPreSleepCustom] = useState(
    initialDream?.preSleepCustom || ""
  );

  const [title, setTitle] = useState(initialDream?.title || "");
  const [narrative, setNarrative] = useState(initialDream?.narrative || "");
  const [symbols, setSymbols] = useState<string[]>(initialDream?.symbols || []);
  const [symbolInput, setSymbolInput] = useState("");
  const [groupName, setGroupName] = useState(initialDream?.groupName || "");
  const [virtueConnection, setVirtueConnection] = useState(
    initialDream?.virtueConnection || ""
  );
  const [ethicalAction, setEthicalAction] = useState(
    initialDream?.ethicalAction || ""
  );

  const [notableMarkers, setNotableMarkers] = useState<string[]>(
    initialDream?.notableMarkers || []
  );
  const [notableCustom, setNotableCustom] = useState(
    initialDream?.notableCustom || ""
  );
  const [wakeFeelings, setWakeFeelings] = useState<string[]>(
    initialDream?.wakeFeelings || []
  );
  const [wakeCustom, setWakeCustom] = useState(initialDream?.wakeCustom || "");
  const [emotionalValence, setEmotionalValence] = useState<EmotionalValence>(
    initialDream?.emotionalValence || "neutra"
  );

  const [clarity, setClarity] = useState<ClarityScore>(
    initialDream?.clarity || 3
  );
  const [emotion, setEmotion] = useState<EmotionScore>(
    initialDream?.emotion || 3
  );
  const [confirmation, setConfirmation] = useState<ConfirmationScore>(
    initialDream?.confirmation ?? 0
  );

  const [dayReverberation, setDayReverberation] = useState(
    initialDream?.dayReverberation || ""
  );
  const [personalInterpretation, setPersonalInterpretation] = useState(
    initialDream?.personalInterpretation || ""
  );
  const [sevenDayReview, setSevenDayReview] = useState(
    initialDream?.sevenDayReview || ""
  );

  const [showExtraContext, setShowExtraContext] = useState(
    Boolean(
      isEdit &&
        (initialDream?.approxTime ||
          initialDream?.sleepLocation ||
          initialDream?.preSleepStates?.length ||
          initialDream?.preSleepCustom)
    )
  );
  const [showReflection, setShowReflection] = useState(
    Boolean(
      isEdit &&
        (initialDream?.personalInterpretation || initialDream?.dayReverberation)
    )
  );
  const [showCompass, setShowCompass] = useState(
    Boolean(
      isEdit &&
        (initialDream?.virtueConnection || initialDream?.ethicalAction)
    )
  );
  const [showReview, setShowReview] = useState(
    Boolean(isEdit || initialDream?.sevenDayReview)
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const contextFilledCount = [
    approxTime.trim(),
    sleepLocation.trim(),
    preSleepStates.length > 0,
    preSleepCustom.trim(),
  ].filter(Boolean).length;
  const reflectionFilledCount = [
    personalInterpretation.trim(),
    dayReverberation.trim(),
  ].filter(Boolean).length;
  const compassFilledCount = [
    virtueConnection.trim(),
    ethicalAction.trim(),
  ].filter(Boolean).length;
  const reviewFilledCount = sevenDayReview.trim() ? 1 : 0;

  const clarityOpts = getClarityOptions(lang);
  const emotionOpts = getEmotionOptions(lang);
  const confirmationOpts = getConfirmationOptions(lang);

  const cecTotal = calculateCecTotal(clarity, emotion, confirmation);
  const cecClass = classifyCecScore(cecTotal, lang);
  const hasSensitiveMarker = notableMarkers.some((m) =>
    m.toLowerCase().includes("sensível")
  );

  function toggleChip(
    list: string[],
    value: string,
    setter: (v: string[]) => void
  ) {
    playSfx("chip");
    if (list.includes(value)) {
      setter(list.filter((item) => item !== value));
    } else {
      setter([...list, value]);
    }
  }

  function addSymbolTag() {
    const cleaned = symbolInput
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (cleaned.length === 0) return;

    const merged = [...symbols];
    let addedAny = false;
    for (const item of cleaned) {
      if (
        !merged.some((existing) => existing.toLowerCase() === item.toLowerCase())
      ) {
        merged.push(item);
        addedAny = true;
      }
    }
    if (addedAny) {
      playSfx("tagAdd");
    }
    setSymbols(merged);
    setSymbolInput("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!narrative.trim()) {
      playSfx("error");
      setErrorMsg(t("form.narrativeRequired"));
      return;
    }

    setErrorMsg("");
    setSaving(true);

    try {
      const autoTitle =
        title.trim() ||
        narrative.trim().split(/\s+/).slice(0, 6).join(" ") + "...";

      const markReviewed =
        Boolean(sevenDayReview.trim()) ||
        (isEdit &&
          confirmation !== initialDream?.confirmation &&
          confirmation > 0);

      const cleanGroup = groupName.trim();
      if (cleanGroup) {
        registerSavedGroupName(cleanGroup);
      }

      const payload = {
        dreamDate,
        approxTime: approxTime.trim(),
        sleepLocation: sleepLocation.trim(),
        preSleepStates,
        preSleepCustom: preSleepCustom.trim(),
        title: autoTitle,
        narrative: narrative.trim(),
        symbols,
        groupName: cleanGroup,
        virtueConnection: virtueConnection.trim(),
        ethicalAction: ethicalAction.trim(),
        notableMarkers,
        notableCustom: notableCustom.trim(),
        wakeFeelings,
        wakeCustom: wakeCustom.trim(),
        emotionalValence,
        clarity,
        emotion,
        confirmation,
        dayReverberation: dayReverberation.trim(),
        personalInterpretation: personalInterpretation.trim(),
        sevenDayReview: sevenDayReview.trim(),
        reviewedAt: markReviewed
          ? initialDream?.reviewedAt || new Date().toISOString()
          : initialDream?.reviewedAt,
      };

      const beforeDreams = await db.dreams.toArray();
      const beforeStats = computeGamificationStats(beforeDreams, todayStr);
      const beforeUnlocked = new Set(
        beforeStats.badges.filter((b) => b.unlocked).map((b) => b.id)
      );

      let savedId: number;
      if (isEdit && initialDream?.id) {
        await updateDreamEntry(initialDream.id, payload);
        savedId = initialDream.id;
      } else {
        savedId = await createDreamEntry(payload);
      }

      const afterDreams = await db.dreams.toArray();
      const afterStats = computeGamificationStats(afterDreams, todayStr);
      const newlyUnlocked = afterStats.badges.find(
        (b) => b.unlocked && !beforeUnlocked.has(b.id)
      );

      const btnRect = submitBtnRef.current?.getBoundingClientRect();
      const origin = btnRect
        ? { x: btnRect.left + btnRect.width / 2, y: btnRect.top }
        : undefined;

      const deltaXp = Math.max(0, afterStats.rawXp - beforeStats.rawXp);

      onSaved(savedId, isEdit, {
        deltaXp,
        origin,
        tierUp:
          afterStats.tierIndex > beforeStats.tierIndex
            ? {
                prevTierIndex: beforeStats.tierIndex,
                nextTierIndex: afterStats.tierIndex,
              }
            : undefined,
        leveledUpTo:
          afterStats.level > beforeStats.level
            ? {
                level: afterStats.level,
                titleKey: afterStats.levelTitleKey,
              }
            : undefined,
        unlockedBadgeTitleKey: newlyUnlocked?.titleKey,
      });
    } catch {
      playSfx("error");
      setErrorMsg(t("form.saveError"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Cabeçalho introdutório da tela */}
      <div className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <CardCrestWatermark />
        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-sky-300">
                <Sparkles className="h-3.5 w-3.5" />
                {isEdit ? t("form.editBadge") : t("form.newBadge")}
              </span>
              <h1 className="tier-foil-title mt-2 text-xl font-bold text-slate-900 dark:text-white">
                {isEdit ? t("form.editTitle") : t("form.newTitle")}
              </h1>
            </div>

            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {t("form.cancel")}
              </button>
            )}
          </div>
          <p className="mt-2.5 max-w-3xl text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
            {t("form.introSubtitle")}
          </p>
        </div>
      </div>

      {/* Macro-Grupo 1: Registro Essencial ao Acordar */}
      <div className="space-y-4">
        <div className="px-1">
          <p className="text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-sky-300">
            {t("form.groupEssentialKicker")}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t("form.groupEssentialHint")}
          </p>
        </div>

        {/* Seção 1: Relato & Símbolos */}
        <section
          aria-labelledby="sec-narrative-title"
          className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
        >
          <CardCrestWatermark />
          <div className="relative z-10">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-sky-300">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="sec-narrative-title"
                    className="tier-foil-title text-base font-bold text-slate-900 dark:text-white"
                  >
                    {t("form.secNarrativeTitle")}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {t("form.secNarrativeSub")}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-700 dark:bg-blue-950/70 dark:text-sky-300">
                {t("form.requiredPill")}
              </span>
            </div>

            {/* Data + Título curto */}
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="dream-date"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t("form.dateLabel")}
                </label>
                <input
                  id="dream-date"
                  type="date"
                  value={dreamDate}
                  onChange={(e) => setDreamDate(e.target.value)}
                  className="w-full min-w-0 max-w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="dream-title"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t("form.titleLabel")}
                </label>
                <input
                  id="dream-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t("form.titlePlaceholder")}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>

            {/* Grupo / série de sonhos (opcional) */}
            <div className="camis-subcard mt-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <label
                htmlFor="dream-group"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                <Library
                  className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400"
                  aria-hidden="true"
                />
                <span>{t("group.formLabel")}</span>
              </label>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {t("group.formHint")}
              </p>
              <div className="relative mt-2">
                <input
                  id="dream-group"
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder={t("group.formPlaceholder")}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2 pr-9 text-sm text-slate-900 outline-none transition focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                {groupName.length > 0 && (
                  <button
                    type="button"
                    aria-label={t("group.nonePill")}
                    onClick={() => {
                      playSfx("clique");
                      setGroupName("");
                    }}
                    className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
              {existingGroups.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {t("group.formExistingPrefix")}
                  </span>
                  {existingGroups.map((grp) => {
                    const selected = groupName.trim() === grp;
                    return (
                      <button
                        key={grp}
                        type="button"
                        onClick={() => {
                          playSfx("chip");
                          setGroupName(selected ? "" : grp);
                        }}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                          selected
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
            </div>

            {/* Narrativa livre */}
            <div className="mt-4">
              <label
                htmlFor="dream-narrative"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {t("form.narrativeLabel")}
              </label>
              <textarea
                id="dream-narrative"
                rows={5}
                value={narrative}
                onChange={(e) => setNarrative(e.target.value)}
                placeholder={t("form.narrativePlaceholder")}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                required
              />
            </div>

            {/* Sub-bloco separado: Tags de símbolos */}
            <div className="camis-subcard mt-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <label
                htmlFor="symbol-input"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                <Tag className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                <span>{t("form.symbolsLabel")}</span>
              </label>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {t("form.symbolsHint")}
              </p>
              <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  id="symbol-input"
                  type="text"
                  value={symbolInput}
                  onChange={(e) => setSymbolInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSymbolTag();
                    }
                  }}
                  placeholder={t("form.symbolsPlaceholder")}
                  className="w-full min-w-0 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 sm:flex-1 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={addSymbolTag}
                  className="inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 sm:w-auto dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" />
                  <span>{t("form.addSymbol")}</span>
                </button>
              </div>
              {symbols.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {symbols.map((sym) => (
                    <span
                      key={sym}
                      className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/70 dark:text-sky-300"
                    >
                      #{sym}
                      <button
                        type="button"
                        aria-label={t("form.removeSymbolAria", { symbol: sym })}
                        onClick={() => {
                          playSfx("delete");
                          setSymbols(symbols.filter((item) => item !== sym));
                        }}
                        className="rounded-full p-0.5 hover:bg-blue-200/70 dark:hover:bg-sky-500/30"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Seção 2: Escala CEC Interativa */}
        <section
          id="cec-scale-section"
          aria-labelledby="sec-cec-title"
          className="camis-surface-card scroll-mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
        >
          <CardCrestWatermark />
          <div className="relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-sky-300">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="sec-cec-title"
                    className="tier-foil-title text-base font-bold text-slate-900 dark:text-white"
                  >
                    2. {t("form.cecTitle")}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {t("form.cecSubtitle")}
                  </p>
                </div>
              </div>

              <div className="camis-subcard flex items-center gap-2.5 rounded-2xl border border-blue-200/80 bg-blue-50 px-4 py-2 dark:border-sky-500/30 dark:bg-blue-950/60">
                <span className="font-display-num text-xl text-blue-600 dark:text-sky-400">
                  {cecTotal}
                </span>
                <div className="text-left leading-tight">
                  <span className="block text-[11px] font-bold uppercase tracking-wide text-blue-700 dark:text-sky-300">
                    {cecClass.title}
                  </span>
                  <span className="block text-[11px] text-slate-600 dark:text-slate-400">
                    {t("form.cecOutOf")}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-3.5">
              {/* 1. Clareza */}
              <div className="camis-subcard space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5 sm:p-4 dark:border-slate-800 dark:bg-slate-950/50">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {t("form.clarityHeading", { n: clarity })}
                  </span>
                  <span className="text-xs font-medium text-blue-600 dark:text-sky-400">
                    {clarityOpts.find((o) => o.value === clarity)?.label}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {clarityOpts.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        playScaleStep(opt.value);
                        setClarity(opt.value);
                      }}
                      className={`min-h-[40px] rounded-full py-2 text-sm font-bold transition ${
                        clarity === opt.value
                          ? "bg-blue-600 text-white shadow-sm dark:bg-blue-500"
                          : "bg-white text-slate-700 ring-1 ring-slate-200/80 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-700"
                      }`}
                    >
                      {opt.value}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {clarityOpts.find((o) => o.value === clarity)?.description}
                </p>
              </div>

              {/* 2. Emoção */}
              <div className="camis-subcard space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5 sm:p-4 dark:border-slate-800 dark:bg-slate-950/50">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {t("form.emotionHeading", { n: emotion })}
                  </span>
                  <span className="text-xs font-medium text-blue-600 dark:text-sky-400">
                    {emotionOpts.find((o) => o.value === emotion)?.label}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {emotionOpts.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        playScaleStep(opt.value);
                        setEmotion(opt.value);
                      }}
                      className={`min-h-[40px] rounded-full py-2 text-sm font-bold transition ${
                        emotion === opt.value
                          ? "bg-blue-600 text-white shadow-sm dark:bg-blue-500"
                          : "bg-white text-slate-700 ring-1 ring-slate-200/80 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-700"
                      }`}
                    >
                      {opt.value}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {emotionOpts.find((o) => o.value === emotion)?.description}
                </p>

                <div className="mt-3 flex flex-col gap-2 border-t border-slate-200/70 pt-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t("form.valenceLabel")}
                  </span>
                  <div className="grid w-full grid-cols-3 gap-1 rounded-full bg-slate-200/70 p-1 sm:inline-flex sm:w-auto dark:bg-slate-800">
                    {(
                      [
                        { id: "positiva", label: t("form.valencePositive") },
                        { id: "neutra", label: t("form.valenceNeutral") },
                        {
                          id: "desafiadora",
                          label: t("form.valenceChallenging"),
                        },
                      ] as const
                    ).map((val) => (
                      <button
                        key={val.id}
                        type="button"
                        onClick={() => {
                          playSfx("chip");
                          setEmotionalValence(val.id);
                        }}
                        className={`min-h-[34px] rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                          emotionalValence === val.id
                            ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-sky-300"
                            : "text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        {val.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 3. Confirmação */}
              <div className="camis-subcard space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5 sm:p-4 dark:border-slate-800 dark:bg-slate-950/50">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {t("form.confirmationHeading", { n: confirmation })}
                  </span>
                  <span className="text-xs font-medium text-blue-600 dark:text-sky-400">
                    {
                      confirmationOpts.find((o) => o.value === confirmation)
                        ?.label
                    }
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
                  {confirmationOpts.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        playScaleStep(opt.value);
                        setConfirmation(opt.value);
                      }}
                      className={`min-h-[40px] rounded-full py-2 text-sm font-bold transition ${
                        confirmation === opt.value
                          ? "bg-blue-600 text-white shadow-sm dark:bg-blue-500"
                          : "bg-white text-slate-700 ring-1 ring-slate-200/80 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-slate-700"
                      }`}
                    >
                      {opt.value}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {
                    confirmationOpts.find((o) => o.value === confirmation)
                      ?.description
                  }
                </p>
              </div>
            </div>

            {/* Leitura da faixa atual */}
            <div className="camis-subcard mt-4 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 text-xs leading-relaxed text-slate-700 dark:border-sky-500/20 dark:bg-slate-950/80 dark:text-slate-300">
              <p className="font-bold text-blue-800 dark:text-sky-300">
                {t("form.readingPrefix", {
                  range: cecClass.rangeLabel,
                  title: cecClass.title,
                })}
              </p>
              <p className="mt-1">{cecClass.summary}</p>
              <p className="mt-1 text-slate-600 dark:text-slate-400">
                {cecClass.guidance}
              </p>
            </div>
          </div>
        </section>

        {/* Seção 3: Despertar & Pontos Marcantes */}
        <section
          aria-labelledby="sec-waking-title"
          className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
        >
          <CardCrestWatermark />
          <div className="relative z-10">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-sky-300">
                  <Sun className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="sec-waking-title"
                    className="tier-foil-title text-base font-bold text-slate-900 dark:text-white"
                  >
                    {t("form.secWakingTitle")}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {t("form.secWakingSub")}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {t("form.optionalPill")}
              </span>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              {/* Subcard A: Sentimentos ao acordar */}
              <div className="camis-subcard flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <div>
                  <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                    {t("form.wakeTitle")}
                  </span>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {t("form.wakeHint")}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {WAKE_FEELING_SUGGESTIONS.map((item) => {
                      const selected = wakeFeelings.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() =>
                            toggleChip(wakeFeelings, item, setWakeFeelings)
                          }
                          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                            selected
                              ? "bg-blue-600 text-white dark:bg-blue-500"
                              : "bg-white text-slate-700 ring-1 ring-slate-200/80 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                          }`}
                        >
                          {translateSuggestionTag(item, lang)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="wake-custom"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    {t("form.wakeCustom")}
                  </label>
                  <input
                    id="wake-custom"
                    type="text"
                    value={wakeCustom}
                    onChange={(e) => setWakeCustom(e.target.value)}
                    placeholder={t("form.optional")}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Subcard B: Pontos marcantes */}
              <div className="camis-subcard flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <div>
                  <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                    {t("form.markersTitle")}
                  </span>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {t("form.markersHint")}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {NOTABLE_MARKER_SUGGESTIONS.map((item) => {
                      const selected = notableMarkers.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() =>
                            toggleChip(notableMarkers, item, setNotableMarkers)
                          }
                          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                            selected
                              ? "bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950"
                              : "bg-white text-slate-700 ring-1 ring-slate-200/80 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                          }`}
                        >
                          {translateSuggestionTag(item, lang)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="notable-custom"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    {t("form.notableCustom")}
                  </label>
                  <input
                    id="notable-custom"
                    type="text"
                    value={notableCustom}
                    onChange={(e) => setNotableCustom(e.target.value)}
                    placeholder={t("form.optional")}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            {hasSensitiveMarker && (
              <div className="camis-subcard mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <p>
                  <strong>{t("form.sensitiveTitle")}</strong>{" "}
                  {t("form.sensitiveBody")}
                </p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Macro-Grupo 2: Contexto & Discernimento (Opcional) */}
      <div className="space-y-3.5 pt-2">
        <div className="px-1">
          <p className="text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-sky-300">
            {t("form.groupOptionalKicker")}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {t("form.groupOptionalHint")}
          </p>
        </div>

        {/* Bloco Opcional A: Contexto do Sono */}
        <section
          aria-labelledby="sec-context-title"
          className="camis-surface-card rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <CardCrestWatermark />
          <button
            type="button"
            aria-expanded={showExtraContext}
            aria-controls="panel-sleep-context"
            onClick={() => {
              playSfx("tab");
              setShowExtraContext((prev) => !prev);
            }}
            className="relative z-10 flex w-full items-start justify-between gap-3 px-5 py-4 text-left sm:px-6"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-sky-300">
                <Moon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    id="sec-context-title"
                    className="tier-foil-title text-sm font-bold text-slate-900 dark:text-white"
                  >
                    {t("form.secContextTitle")}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {t("form.secContextBadge")}
                  </span>
                  {contextFilledCount > 0 && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {t("form.filledCountPill", { n: contextFilledCount })}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t("form.secContextSub")}
                </p>
              </div>
            </div>
            <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
              {showExtraContext ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </span>
          </button>

          {showExtraContext && (
            <div
              id="panel-sleep-context"
              className="relative z-10 space-y-4 border-t border-slate-100 px-5 pb-5 pt-4 dark:border-slate-800 sm:px-6"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="approx-time"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    {t("form.approxTime")}
                  </label>
                  <input
                    id="approx-time"
                    type="text"
                    value={approxTime}
                    onChange={(e) => setApproxTime(e.target.value)}
                    placeholder={t("form.approxTimePlaceholder")}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="sleep-location"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    {t("form.sleepLocation")}
                  </label>
                  <input
                    id="sleep-location"
                    type="text"
                    value={sleepLocation}
                    onChange={(e) => setSleepLocation(e.target.value)}
                    placeholder={t("form.sleepLocationPlaceholder")}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div className="camis-subcard space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <div>
                  <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t("form.preSleepLabel")}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {PRE_SLEEP_SUGGESTIONS.map((item) => {
                      const selected = preSleepStates.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() =>
                            toggleChip(preSleepStates, item, setPreSleepStates)
                          }
                          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                            selected
                              ? "bg-blue-600 text-white dark:bg-blue-500"
                              : "bg-white text-slate-700 ring-1 ring-slate-200/80 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                          }`}
                        >
                          {translateSuggestionTag(item, lang)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="pre-sleep-custom"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    {t("form.preSleepCustom")}
                  </label>
                  <input
                    id="pre-sleep-custom"
                    type="text"
                    value={preSleepCustom}
                    onChange={(e) => setPreSleepCustom(e.target.value)}
                    placeholder={t("form.optional")}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Bloco Opcional B: Reflexão Pessoal (Olhar subjetivo) */}
        <section
          aria-labelledby="sec-reflection-title"
          className="camis-surface-card rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <CardCrestWatermark />
          <button
            type="button"
            aria-expanded={showReflection}
            aria-controls="panel-reflection"
            onClick={() => {
              playSfx("tab");
              setShowReflection((prev) => !prev);
            }}
            className="relative z-10 flex w-full items-start justify-between gap-3 px-5 py-4 text-left sm:px-6"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                <Heart className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    id="sec-reflection-title"
                    className="tier-foil-title text-sm font-bold text-slate-900 dark:text-white"
                  >
                    {t("form.secReflectionTitle")}
                  </span>
                  <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                    {t("form.secReflectionBadge")}
                  </span>
                  {reflectionFilledCount > 0 && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {t("form.filledCountPill", { n: reflectionFilledCount })}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t("form.secReflectionSub")}
                </p>
              </div>
            </div>
            <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
              {showReflection ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </span>
          </button>

          {showReflection && (
            <div
              id="panel-reflection"
              className="relative z-10 space-y-4 border-t border-slate-100 px-5 pb-5 pt-4 dark:border-slate-800 sm:px-6"
            >
              <p className="camis-subcard rounded-2xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                {t("form.reflectionCallout")}
              </p>

              <div>
                <label
                  htmlFor="personal-interpretation"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t("form.interpretationLabel")}
                </label>
                <textarea
                  id="personal-interpretation"
                  rows={3}
                  value={personalInterpretation}
                  onChange={(e) => setPersonalInterpretation(e.target.value)}
                  placeholder={t("form.interpretationPlaceholder")}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="day-reverberation"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t("form.dayReverbLabel")}
                </label>
                <textarea
                  id="day-reverberation"
                  rows={2}
                  value={dayReverberation}
                  onChange={(e) => setDayReverberation(e.target.value)}
                  placeholder={t("form.dayReverbPlaceholder")}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>
          )}
        </section>

        {/* Bloco Opcional C: Bússola dos 3 Cs (Direção ética prática) */}
        <section
          aria-labelledby="sec-compass-title"
          className="camis-surface-card rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <CardCrestWatermark />
          <button
            type="button"
            aria-expanded={showCompass}
            aria-controls="panel-compass"
            onClick={() => {
              playSfx("tab");
              setShowCompass((prev) => !prev);
            }}
            className="relative z-10 flex w-full items-start justify-between gap-3 px-5 py-4 text-left sm:px-6"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-sky-300">
                <Compass className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    id="sec-compass-title"
                    className="tier-foil-title text-sm font-bold text-slate-900 dark:text-white"
                  >
                    {t("form.secCompassTitle")}
                  </span>
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/70 dark:text-sky-300">
                    {t("form.secCompassBadge")}
                  </span>
                  {compassFilledCount > 0 && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {t("form.filledCountPill", { n: compassFilledCount })}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t("form.secCompassSub")}
                </p>
              </div>
            </div>
            <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
              {showCompass ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </span>
          </button>

          {showCompass && (
            <div
              id="panel-compass"
              className="relative z-10 space-y-4 border-t border-slate-100 px-5 pb-5 pt-4 dark:border-slate-800 sm:px-6"
            >
              <div className="camis-subcard rounded-2xl border border-blue-100 bg-blue-50/60 p-3.5 text-xs dark:border-sky-500/20 dark:bg-blue-950/40">
                <p className="font-bold text-blue-800 dark:text-sky-300">
                  {t("form.compassRelationTitle")}
                </p>
                <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                  {t("form.compassRelationBody")}
                </p>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                  <div className="rounded-2xl bg-white/90 p-2.5 dark:bg-slate-900/80">
                    <p className="font-bold text-slate-800 dark:text-slate-100">
                      {t("form.compassC1Label")}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {t("form.compassC1Desc")}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/90 p-2.5 dark:bg-slate-900/80">
                    <p className="font-bold text-slate-800 dark:text-slate-100">
                      {t("form.compassC2Label")}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {t("form.compassC2Desc")}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/90 p-2.5 dark:bg-slate-900/80">
                    <p className="font-bold text-slate-800 dark:text-slate-100">
                      {t("form.compassC3Label")}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {t("form.compassC3Desc")}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="virtue-connection"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t("form.virtueLabel")}
                </label>
                <input
                  id="virtue-connection"
                  type="text"
                  value={virtueConnection}
                  onChange={(e) => setVirtueConnection(e.target.value)}
                  placeholder={t("form.virtuePlaceholder")}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="ethical-action"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t("form.ethicalActionLabel")}
                </label>
                <input
                  id="ethical-action"
                  type="text"
                  value={ethicalAction}
                  onChange={(e) => setEthicalAction(e.target.value)}
                  placeholder={t("form.ethicalActionPlaceholder")}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>
          )}
        </section>

        {/* Bloco Opcional D: Revisão de 3 a 7 Dias */}
        <section
          aria-labelledby="sec-review-title"
          className="camis-surface-card rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <CardCrestWatermark />
          <button
            type="button"
            aria-expanded={showReview}
            aria-controls="panel-review"
            onClick={() => {
              playSfx("tab");
              setShowReview((prev) => !prev);
            }}
            className="relative z-10 flex w-full items-start justify-between gap-3 px-5 py-4 text-left sm:px-6"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                <History className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    id="sec-review-title"
                    className="tier-foil-title text-sm font-bold text-slate-900 dark:text-white"
                  >
                    {t("form.secReviewTitle")}
                  </span>
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                    {t("form.secReviewBadge")}
                  </span>
                  {reviewFilledCount > 0 && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {t("form.filledCountPill", { n: reviewFilledCount })}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t("form.secReviewSub")}
                </p>
              </div>
            </div>
            <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
              {showReview ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </span>
          </button>

          {showReview && (
            <div
              id="panel-review"
              className="relative z-10 space-y-4 border-t border-slate-100 px-5 pb-5 pt-4 dark:border-slate-800 sm:px-6"
            >
              <div className="camis-subcard flex flex-col gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
                <p className="leading-relaxed">{t("form.reviewCecHint")}</p>
                <button
                  type="button"
                  onClick={() => {
                    playSfx("clique");
                    document
                      .getElementById("cec-scale-section")
                      ?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold text-amber-900 shadow-sm ring-1 ring-amber-200 transition hover:bg-amber-100 sm:self-center dark:bg-slate-900 dark:text-amber-300 dark:ring-amber-500/30 dark:hover:bg-slate-800"
                >
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("form.jumpToCecBtn")}</span>
                </button>
              </div>

              <div>
                <label
                  htmlFor="seven-day-review"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t("form.sevenDayLabel")}
                </label>
                <textarea
                  id="seven-day-review"
                  rows={3}
                  value={sevenDayReview}
                  onChange={(e) => setSevenDayReview(e.target.value)}
                  placeholder={t("form.sevenDayPlaceholder")}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>
          )}
        </section>
      </div>

      {errorMsg && (
        <p
          role="alert"
          className="rounded-2xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
        >
          {errorMsg}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[46px] w-full rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 sm:w-auto dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {t("form.back")}
          </button>
        )}
        <button
          ref={submitBtnRef}
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-7 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60 sm:w-auto dark:bg-blue-500 dark:hover:bg-blue-400"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>
            {saving
              ? t("form.saving")
              : isEdit
                ? t("form.submitEdit")
                : t("form.submitNew")}
          </span>
        </button>
      </div>
    </form>
  );
}
