"use client";

import { useRef, useState } from "react";
import { Compass, Download, History, Upload } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { exportAllDreamsJson, importDreamsFromJson } from "@/lib/db";
import type { GamificationStats } from "@/lib/gamification";
import { playSfx } from "@/lib/sound-effects";
import type { DreamEntry } from "@/lib/types";
import {
  AchievementsAndCosmeticsSection,
  ProgressionTrackSection,
} from "./ProgressionTrackAndBadges";
import { CardCrestWatermark } from "./VisualProgressionLayer";

interface ExplorerDashboardProps {
  stats: GamificationStats;
  onEditDream: (dream: DreamEntry) => void;
}

export function ExplorerDashboard({
  stats,
  onEditDream,
}: ExplorerDashboardProps) {
  const { t, formatNumber, formatDreamDate } = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupFeedback, setBackupFeedback] = useState("");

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

  return (
    <div className="space-y-5">
      {/* Radar de Revisão (3 a 7 dias) */}
      <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <CardCrestWatermark />
        <div className="relative z-10">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-blue-600 dark:text-sky-400" />
            <h3 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white">
              {t("explorer.radarTitle")}
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {t("explorer.radarDesc")}
          </p>

          {stats.pendingReviewDreams.length === 0 ? (
            <p className="camis-subcard mt-4 rounded-2xl border border-slate-200/70 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              {t("explorer.radarEmpty")}
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {stats.pendingReviewDreams.slice(0, 5).map((dream) => (
                <div
                  key={dream.id}
                  className="camis-subcard flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-blue-50/60 p-3.5 dark:border-sky-500/20 dark:bg-slate-950"
                >
                  <div className="relative z-10">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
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
                    className="relative z-10 rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700 dark:bg-sky-400 dark:text-slate-950"
                  >
                    {t("explorer.radarReviewBtn")}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Descobertas Explorer: Símbolos + Distribuição CEC */}
      <div className="grid gap-5 md:grid-cols-2">
        <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="relative z-10">
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-blue-600 dark:text-sky-400" />
              <h3 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white">
                {t("explorer.symbolsTitle")}
              </h3>
            </div>
            {stats.topSymbols.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                {t("explorer.symbolsEmpty")}
              </p>
            ) : (
              <div className="mt-4 flex flex-wrap gap-2">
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
        </section>

        <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="relative z-10">
            <h3 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white">
              {t("explorer.cecDistTitle")}
            </h3>
            <div className="mt-4 space-y-3 text-xs">
              {[
                {
                  label: t("explorer.cecCommon"),
                  count: stats.cecDistribution.comum,
                  color: "bg-slate-400 dark:bg-slate-500",
                },
                {
                  label: t("explorer.cecObs"),
                  count: stats.cecDistribution.observacao,
                  color: "bg-amber-400",
                },
                {
                  label: t("explorer.cecSpiritual"),
                  count: stats.cecDistribution.espiritual,
                  color: "bg-blue-600 dark:bg-sky-400",
                },
              ].map((row) => {
                const pct = Math.round((row.count / totalDist) * 100);
                return (
                  <div key={row.label} className="space-y-1">
                    <div className="flex justify-between font-semibold text-slate-700 dark:text-slate-300">
                      <span>{row.label}</span>
                      <span>
                        {formatNumber(row.count)} (
                        {stats.totalDreams === 0 ? 0 : pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${row.color}`}
                        style={{
                          width: `${stats.totalDreams === 0 ? 0 : pct}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Trilha dos 6 Tiers & Conquistas / 4 Slots Cosméticos */}
      <ProgressionTrackSection />
      <AchievementsAndCosmeticsSection />

      {/* Backup Local JSON */}
      <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white">
              {t("explorer.backupTitle")}
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {t("explorer.backupDesc")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t("explorer.exportBtn")}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-sky-400 dark:text-slate-950"
            >
              <Upload className="h-3.5 w-3.5" />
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
  );
}
