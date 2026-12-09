"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  BookOpen,
  Check,
  Edit3,
  Layers,
  Library,
  Plus,
  PlusCircle,
  Search,
  X,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { classifyCecScore } from "@/lib/cec-scale";
import {
  getSavedGroupNames,
  getServerSavedGroupNames,
  setDreamGroup,
  subscribeSavedGroups,
  syncGroupMembership,
} from "@/lib/db";
import { isPendingSevenDayReview } from "@/lib/gamification";
import { playSfx } from "@/lib/sound-effects";
import type { CecCategory, DreamEntry } from "@/lib/types";
import { useTodayDateString } from "@/lib/use-today";
import { DreamCard } from "./DreamCard";
import { DreamGroupReview } from "./DreamGroupReview";
import { CardCrestWatermark } from "./VisualProgressionLayer";

export type FilterOption = "all" | CecCategory | "pending";

interface DreamListProps {
  dreams: DreamEntry[];
  onCreateNew: () => void;
  onEditDream: (dream: DreamEntry) => void;
  onDeleteDream: (id: number) => void;
  activeFilter?: FilterOption;
  onFilterChange?: (filter: FilterOption) => void;
  onBatchReviewed?: (groupName: string, deltaXp: number) => void;
}

export function DreamList({
  dreams,
  onCreateNew,
  onEditDream,
  onDeleteDream,
  activeFilter,
  onFilterChange,
  onBatchReviewed,
}: DreamListProps) {
  const { t, formatDreamDate, formatNumber } = useI18n();
  const [query, setQuery] = useState("");
  const [internalFilter, setInternalFilter] = useState<FilterOption>("all");
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"cards" | "group-review">("cards");
  const [organizerOpen, setOrganizerOpen] = useState(false);
  const [orgEditingOriginalName, setOrgEditingOriginalName] = useState<
    string | null
  >(null);
  const [orgNameInput, setOrgNameInput] = useState("");
  const [orgSelectedIds, setOrgSelectedIds] = useState<Set<number>>(
    () => new Set()
  );
  const [orgError, setOrgError] = useState("");
  const [groupToast, setGroupToast] = useState("");
  const todayStr = useTodayDateString();

  const savedGroups = useSyncExternalStore(
    subscribeSavedGroups,
    getSavedGroupNames,
    getServerSavedGroupNames
  );

  const filter = activeFilter ?? internalFilter;

  function handleSetFilter(next: FilterOption) {
    setInternalFilter(next);
    onFilterChange?.(next);
  }

  function showGroupFeedback(message: string) {
    setGroupToast(message);
    setTimeout(() => setGroupToast(""), 3500);
  }

  const groupSummaries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const name of savedGroups) {
      const clean = name.trim();
      if (clean && !counts.has(clean)) counts.set(clean, 0);
    }
    for (const d of dreams) {
      const g = (d.groupName ?? "").trim();
      if (g) counts.set(g, (counts.get(g) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  }, [dreams, savedGroups]);

  const existingGroupNames = useMemo(
    () => groupSummaries.map((g) => g.name),
    [groupSummaries]
  );

  const groupDreams = useMemo(() => {
    if (!selectedGroup) return [];
    return dreams.filter((d) => (d.groupName ?? "").trim() === selectedGroup);
  }, [dreams, selectedGroup]);

  const filterCounts = useMemo(() => {
    let pendingCount = 0;
    let espiritualCount = 0;
    let observacaoCount = 0;
    let comumCount = 0;

    for (const d of dreams) {
      if (isPendingSevenDayReview(d, todayStr)) {
        pendingCount += 1;
      }
      const cat = classifyCecScore(d.cecTotal).category;
      if (cat === "espiritual") espiritualCount += 1;
      else if (cat === "observacao") observacaoCount += 1;
      else comumCount += 1;
    }

    return {
      pendingCount,
      espiritualCount,
      observacaoCount,
      comumCount,
    };
  }, [dreams, todayStr]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dreams.filter((d) => {
      if (selectedGroup && (d.groupName ?? "").trim() !== selectedGroup) {
        return false;
      }
      if (filter === "pending" && !isPendingSevenDayReview(d, todayStr)) {
        return false;
      }
      if (
        filter !== "all" &&
        filter !== "pending" &&
        classifyCecScore(d.cecTotal).category !== filter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.narrative.toLowerCase().includes(q) ||
        d.symbols.some((s) => s.toLowerCase().includes(q)) ||
        d.notableMarkers.some((m) => m.toLowerCase().includes(q)) ||
        (d.groupName ?? "").toLowerCase().includes(q)
      );
    });
  }, [dreams, query, filter, todayStr, selectedGroup]);

  function openOrganizerFor(groupName: string | null) {
    playSfx("tab");
    const target = groupName?.trim() || "";
    setOrgEditingOriginalName(target || null);
    setOrgNameInput(target);
    const ids = new Set<number>();
    if (target) {
      for (const d of dreams) {
        if (d.id !== undefined && (d.groupName ?? "").trim() === target) {
          ids.add(d.id);
        }
      }
    }
    setOrgSelectedIds(ids);
    setOrgError("");
    setOrganizerOpen(true);
  }

  function toggleMemberId(id: number) {
    playSfx("chip");
    setOrgSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleSaveOrganizer(e: React.FormEvent) {
    e.preventDefault();
    const clean = orgNameInput.trim();
    if (!clean) {
      playSfx("error");
      setOrgError(t("group.orgNameRequired"));
      return;
    }

    const memberIds = Array.from(orgSelectedIds);
    await syncGroupMembership(
      clean,
      memberIds,
      orgEditingOriginalName ?? undefined
    );
    playSfx("save");
    setOrganizerOpen(false);
    setSelectedGroup(clean);
    showGroupFeedback(
      t("group.toastSaved", { name: clean, count: memberIds.length })
    );
  }

  if (dreams.length === 0) {
    return (
      <div className="camis-surface-card rounded-3xl border border-dashed border-blue-200 bg-white p-8 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-12">
        <CardCrestWatermark />
        <div className="relative z-10 mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-sky-400">
          <BookOpen className="h-7 w-7" />
        </div>
        <h2 className="tier-foil-title relative z-10 mt-4 text-xl font-bold text-slate-900 dark:text-white">
          {t("list.emptyTitle")}
        </h2>
        <p className="relative z-10 mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t("list.emptyDescBefore")}{" "}
          <strong>{t("list.emptyDescHighlight")}</strong>{" "}
          {t("list.emptyDescAfter")}
        </p>
        <button
          type="button"
          onClick={onCreateNew}
          className="relative z-10 mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400"
        >
          <PlusCircle className="h-4 w-4" />
          <span>{t("list.emptyCta")}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Barra de Grupos de Sonhos */}
      <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <CardCrestWatermark />
        <div className="relative z-10 space-y-3">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Library
                  className="h-4 w-4 text-indigo-600 dark:text-indigo-400"
                  aria-hidden="true"
                />
                <h2 className="tier-foil-title text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                  {t("group.barTitle")}
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t("group.barSub")}
              </p>
            </div>

            <button
              type="button"
              onClick={() => openOrganizerFor(selectedGroup)}
              className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 self-start rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 sm:self-center dark:border-indigo-500/30 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("group.newGroupBtn")}</span>
            </button>
          </div>

          {groupSummaries.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t("group.emptyGroupsHint")}
            </p>
          ) : (
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              <button
                type="button"
                onClick={() => {
                  playSfx("chip");
                  setSelectedGroup(null);
                  setViewMode("cards");
                }}
                className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedGroup === null
                    ? "bg-slate-900 text-white dark:bg-sky-400 dark:text-slate-950"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {t("group.allRecordsPill", {
                  count: formatNumber(dreams.length),
                })}
              </button>
              {groupSummaries.map((grp) => {
                const active = selectedGroup === grp.name;
                return (
                  <button
                    key={grp.name}
                    type="button"
                    onClick={() => {
                      playSfx("chip");
                      setSelectedGroup(grp.name);
                      if (grp.count === 0) setViewMode("cards");
                    }}
                    className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-indigo-600 text-white shadow-sm dark:bg-indigo-500"
                        : "bg-indigo-50/80 text-indigo-800 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:text-indigo-200"
                    }`}
                  >
                    {t("group.groupPill", {
                      name: grp.name,
                      count: formatNumber(grp.count),
                    })}
                  </button>
                );
              })}
            </div>
          )}

          {groupToast && (
            <p
              role="status"
              className="rounded-2xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              {groupToast}
            </p>
          )}

          {/* Organizador / Criador de Grupo Inline */}
          {organizerOpen && (
            <form
              onSubmit={handleSaveOrganizer}
              className="camis-subcard space-y-3 rounded-2xl border border-indigo-200/80 bg-slate-50/90 p-4 dark:border-indigo-500/30 dark:bg-slate-950/80"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-indigo-800 dark:text-indigo-300">
                  {orgEditingOriginalName
                    ? t("group.orgTitleEdit", { name: orgEditingOriginalName })
                    : t("group.orgTitleNew")}
                </h3>
                <button
                  type="button"
                  aria-label={t("group.orgCancelBtn")}
                  onClick={() => setOrganizerOpen(false)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div>
                <label
                  htmlFor="group-organizer-name"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t("group.orgNameLabel")}
                </label>
                <input
                  id="group-organizer-name"
                  type="text"
                  value={orgNameInput}
                  onChange={(e) => setOrgNameInput(e.target.value)}
                  placeholder={t("group.orgNamePlaceholder")}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {existingGroupNames.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {t("group.orgExistingLabel")}
                  </span>
                  {existingGroupNames.map((gName) => (
                    <button
                      key={gName}
                      type="button"
                      onClick={() => openOrganizerFor(gName)}
                      className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
                    >
                      {gName}
                    </button>
                  ))}
                </div>
              )}

              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t("group.orgMembersLabel", {
                      count: formatNumber(orgSelectedIds.size),
                    })}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("chip");
                        setOrgSelectedIds(
                          new Set(
                            dreams
                              .map((d) => d.id)
                              .filter((id): id is number => id !== undefined)
                          )
                        );
                      }}
                      className="text-[11px] font-semibold text-blue-600 hover:underline dark:text-sky-400"
                    >
                      {t("group.orgSelectAll")}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("chip");
                        setOrgSelectedIds(new Set());
                      }}
                      className="text-[11px] font-semibold text-slate-500 hover:underline dark:text-slate-400"
                    >
                      {t("group.orgClearSelection")}
                    </button>
                  </div>
                </div>

                <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                  {dreams.map((d) => {
                    if (d.id === undefined) return null;
                    const checked = orgSelectedIds.has(d.id);
                    const otherGroup =
                      d.groupName?.trim() &&
                      d.groupName.trim() !== orgNameInput.trim()
                        ? d.groupName.trim()
                        : null;

                    return (
                      <button
                        key={d.id}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleMemberId(d.id!)}
                        className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-left text-xs transition ${
                          checked
                            ? "border-blue-400 bg-blue-50/70 dark:border-sky-400/50 dark:bg-blue-950/50"
                            : "border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              checked
                                ? "border-blue-600 bg-blue-600 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-slate-950"
                                : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-950"
                            }`}
                          >
                            {checked && (
                              <Check className="h-3 w-3" aria-hidden="true" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900 dark:text-white">
                              {d.title}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {formatDreamDate(d.dreamDate)} · CEC {d.cecTotal}
                              /15
                            </p>
                          </div>
                        </div>

                        {otherGroup && (
                          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {t("group.orgOtherGroupTag", { name: otherGroup })}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {orgError && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-rose-600 dark:text-rose-400"
                >
                  {orgError}
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOrganizerOpen(false)}
                  className="min-h-[38px] rounded-full border border-slate-300 px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {t("group.orgCancelBtn")}
                </button>
                <button
                  type="submit"
                  className="min-h-[38px] rounded-full bg-blue-600 px-5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700 dark:bg-blue-500"
                >
                  {t("group.orgSaveBtn")}
                </button>
              </div>
            </form>
          )}

          {/* Banner do Grupo Selecionado */}
          {selectedGroup && (
            <div className="camis-subcard flex flex-col gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-indigo-500/30 dark:bg-indigo-950/35">
              <div>
                <p className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                  {t("group.activeBannerTitle", { name: selectedGroup })}
                </p>
                <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                  {groupDreams.length > 0
                    ? t("group.activeBannerSub", {
                        count: formatNumber(groupDreams.length),
                      })
                    : t("group.activeEmptySub")}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {groupDreams.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      playSfx("tab");
                      setViewMode((prev) =>
                        prev === "group-review" ? "cards" : "group-review"
                      );
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 dark:bg-indigo-500"
                  >
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {viewMode === "group-review"
                        ? t("group.viewIndividualBtn")
                        : t("group.reviewSetBtn", {
                            count: formatNumber(groupDreams.length),
                          })}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openOrganizerFor(selectedGroup)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-indigo-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-500/30 dark:bg-slate-900 dark:text-indigo-200"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("group.manageMembersBtn")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSfx("clique");
                    setSelectedGroup(null);
                    setViewMode("cards");
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-white/80 dark:text-slate-300 dark:hover:bg-slate-900"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("group.clearGroupBtn")}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Modo Revisão de Grupo Completo OU Lista Individual */}
      {selectedGroup &&
      viewMode === "group-review" &&
      groupDreams.length > 0 ? (
        <DreamGroupReview
          groupName={selectedGroup}
          dreams={groupDreams}
          onBackToIndividual={() => setViewMode("cards")}
          onExitGroup={() => {
            setSelectedGroup(null);
            setViewMode("cards");
          }}
          onManageGroup={() => openOrganizerFor(selectedGroup)}
          onEditDream={onEditDream}
          onBatchReviewed={onBatchReviewed}
        />
      ) : (
        <>
          {/* Barra de busca e filtros */}
          <div className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("list.searchPlaceholder")}
                  className="min-h-[42px] w-full rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                {query.length > 0 && (
                  <button
                    type="button"
                    aria-label={t("dash.clearSearchAria")}
                    onClick={() => {
                      playSfx("clique");
                      setQuery("");
                    }}
                    className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={onCreateNew}
                className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400"
              >
                <PlusCircle className="h-4 w-4" />
                <span>{t("list.newDreamBtn")}</span>
              </button>
            </div>

            <div className="relative z-10 -mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              {(
                [
                  {
                    id: "all",
                    label: t("list.filterAll", {
                      count: formatNumber(dreams.length),
                    }),
                  },
                  {
                    id: "pending",
                    label: t("dash.filterPendingCount", {
                      count: formatNumber(filterCounts.pendingCount),
                    }),
                  },
                  {
                    id: "espiritual",
                    label: t("dash.filterEspiritualCount", {
                      count: formatNumber(filterCounts.espiritualCount),
                    }),
                  },
                  {
                    id: "observacao",
                    label: t("dash.filterObservacaoCount", {
                      count: formatNumber(filterCounts.observacaoCount),
                    }),
                  },
                  {
                    id: "comum",
                    label: t("dash.filterComumCount", {
                      count: formatNumber(filterCounts.comumCount),
                    }),
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playSfx("chip");
                    handleSetFilter(item.id);
                  }}
                  className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    filter === item.id
                      ? "bg-slate-900 text-white dark:bg-sky-400 dark:text-slate-950"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              <p>{t("list.noResults")}</p>
              {(query.trim().length > 0 ||
                filter !== "all" ||
                selectedGroup !== null) && (
                <button
                  type="button"
                  onClick={() => {
                    playSfx("clique");
                    setQuery("");
                    handleSetFilter("all");
                    setSelectedGroup(null);
                  }}
                  className="mt-3 inline-flex min-h-[38px] items-center justify-center rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  {t("dash.clearFiltersBtn")}
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-4">
              {filtered.map((dream) => (
                <DreamCard
                  key={dream.id}
                  dream={dream}
                  onEdit={onEditDream}
                  onDelete={onDeleteDream}
                  existingGroups={existingGroupNames}
                  onOpenGroup={(grp) => {
                    setSelectedGroup(grp);
                    setViewMode("group-review");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  onAssignGroup={(id, grp) => {
                    void setDreamGroup(id, grp);
                  }}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
