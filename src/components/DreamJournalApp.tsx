"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BookOpenCheck, ShieldCheck } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { deleteDreamEntry } from "@/lib/db";
import { playSfx } from "@/lib/sound-effects";
import type { DreamEntry } from "@/lib/types";
import { AvatarProgressCard } from "./AvatarProgressCard";
import { BookAffiliateBanner } from "./BookAffiliateBanner";
import { BottomNav, type AppTab } from "./BottomNav";
import { DreamForm, type SaveCelebration } from "./DreamForm";
import { DreamList } from "./DreamList";
import { ExplorerDashboard } from "./ExplorerDashboard";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { PixSupportCard } from "./PixSupportCard";
import { useProgression } from "./ProgressionProvider";

export function DreamJournalApp() {
  const { t } = useI18n();
  const {
    dreams,
    stats,
    activeTierIndex,
    unlockedTierIndex,
    isXpLocked,
    celebrateXpGain,
  } = useProgression();

  const [activeTab, setActiveTab] = useState<AppTab>("diary");
  const [editingDream, setEditingDream] = useState<DreamEntry | null>(null);
  const [toast, setToast] = useState("");

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => setToast(""), 3500);
  }

  function handleSelectTab(tab: AppTab) {
    if (tab !== "new") {
      setEditingDream(null);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleEditDream(dream: DreamEntry) {
    setEditingDream(dream);
    setActiveTab("new");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDeleteDream(id: number) {
    await deleteDreamEntry(id);
    playSfx("delete");
    showToast(t("toast.deleted"));
  }

  function handleSaved(
    _savedId: number,
    isEdit: boolean,
    celebration?: SaveCelebration
  ) {
    setEditingDream(null);
    setActiveTab("diary");

    if (isXpLocked) {
      playSfx("save");
      showToast(
        t("toast.xpLockedSave", {
          tier: t(`prog.tier_${activeTierIndex}`),
          maxTier: t(`prog.tier_${unlockedTierIndex}`),
        })
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (celebration?.deltaXp && celebration.deltaXp > 0) {
      celebrateXpGain(
        celebration.deltaXp,
        celebration.origin,
        celebration.tierUp
      );
    }

    if (celebration?.leveledUpTo || celebration?.unlockedBadgeTitleKey) {
      if (!celebration.tierUp) {
        playSfx("achievement");
      }
      if (celebration.leveledUpTo && celebration.unlockedBadgeTitleKey) {
        showToast(
          t("toast.levelAndBadge", {
            level: celebration.leveledUpTo.level,
            title: t(celebration.leveledUpTo.titleKey),
            badge: t(celebration.unlockedBadgeTitleKey),
          })
        );
      } else if (celebration.leveledUpTo) {
        showToast(
          t("toast.levelUp", {
            level: celebration.leveledUpTo.level,
            title: t(celebration.leveledUpTo.titleKey),
          })
        );
      } else if (celebration.unlockedBadgeTitleKey) {
        showToast(
          t("toast.badgeUnlocked", {
            badge: t(celebration.unlockedBadgeTitleKey),
          })
        );
      }
    } else {
      playSfx("save");
      showToast(isEdit ? t("toast.savedEdit") : t("toast.savedNew"));
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        level={stats.level}
        streak={stats.currentStreak}
        onLogoClick={() => handleSelectTab("diary")}
      />

      <BottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        pendingReviewCount={stats.pendingReviewDreams.length}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-6 sm:px-6">
        {toast && (
          <div
            role="status"
            className="rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800 shadow-sm dark:border-sky-500/30 dark:bg-blue-950/70 dark:text-sky-200"
          >
            {toast}
          </div>
        )}

        {(activeTab === "diary" || activeTab === "patterns") && (
          <AvatarProgressCard />
        )}

        {activeTab === "diary" && (
          <div className="space-y-6">
            {/* Hero compacto focado no hábito matinal */}
            <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-sky-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {t("diary.badge")}
                  </span>
                  <h1 className="tier-foil-title text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                    {t("diary.heroTitle")}
                  </h1>
                  <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                    {t("diary.heroDescBefore")}{" "}
                    <strong>{t("diary.heroClarity")}</strong>,{" "}
                    <strong>{t("diary.heroEmotion")}</strong> {t("diary.heroAnd")}{" "}
                    <strong>{t("diary.heroConfirmation")}</strong>{" "}
                    {t("diary.heroDescMiddle")}{" "}
                    <em>{t("diary.heroBookTitle")}</em>
                    {t("diary.heroDescAfter")}
                  </p>
                </div>

                <Link
                  href="/guia-escala-cec"
                  className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 sm:self-center"
                >
                  <BookOpenCheck className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                  <span>{t("diary.heroGuideCta")}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </section>

            <DreamList
              dreams={dreams}
              onCreateNew={() => handleSelectTab("new")}
              onEditDream={handleEditDream}
              onDeleteDream={handleDeleteDream}
            />
          </div>
        )}

        {activeTab === "new" && (
          <DreamForm
            key={editingDream?.id ?? "new-dream"}
            initialDream={editingDream}
            onSaved={handleSaved}
            onCancel={() => {
              setEditingDream(null);
              setActiveTab("diary");
            }}
          />
        )}

        {activeTab === "patterns" && (
          <ExplorerDashboard stats={stats} onEditDream={handleEditDream} />
        )}

        {activeTab === "guide" && (
          <div className="space-y-6">
            <BookAffiliateBanner />

            <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="relative z-10">
                <h2 className="tier-foil-title text-lg font-bold text-slate-900 dark:text-white">
                  {t("guideTab.practicesTitle")}
                </h2>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  <li>
                    • <strong>{t("guideTab.practice1Title")}</strong>{" "}
                    {t("guideTab.practice1Body")}
                  </li>
                  <li>
                    • <strong>{t("guideTab.practice2Title")}</strong>{" "}
                    {t("guideTab.practice2Body")}
                  </li>
                  <li>
                    • <strong>{t("guideTab.practice3Title")}</strong>{" "}
                    {t("guideTab.practice3Body")}
                  </li>
                </ul>
                <div className="mt-5">
                  <Link
                    href="/guia-escala-cec"
                    className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-5 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100 dark:bg-blue-950/70 dark:text-sky-300"
                  >
                    <span>{t("guideTab.fullGuideCta")}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </section>
          </div>
        )}

        <PixSupportCard />
      </main>

      <Footer />
    </div>
  );
}
