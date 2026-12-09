"use client";

import { BookMarked, ExternalLink } from "lucide-react";
import { SITE_CONFIG, isPlaceholderValue } from "@/config/site";
import { useI18n } from "@/i18n/I18nProvider";
import { CardCrestWatermark } from "./VisualProgressionLayer";

export function BookAffiliateBanner() {
  const { t } = useI18n();
  const isPlaceholder = isPlaceholderValue(SITE_CONFIG.book.affiliateUrl);

  return (
    <section
      aria-labelledby="livro-referencia-titulo"
      className="camis-surface-card camis-surface-card--tinted relative overflow-hidden rounded-3xl border border-blue-200/80 bg-gradient-to-br from-blue-50 via-white to-sky-50 p-6 shadow-sm dark:border-sky-500/30 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950/40"
    >
      <CardCrestWatermark />
      <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-sky-500/20 dark:text-sky-300">
            <BookMarked className="h-3.5 w-3.5" />
            <span>{t("book.badge")}</span>
          </div>
          <h2
            id="livro-referencia-titulo"
            className="tier-foil-title text-lg font-bold text-slate-900 dark:text-white sm:text-xl"
          >
            {t("book.title")}
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {t("book.descBefore")}{" "}
            <strong>{t("book.descHighlight")}</strong>
            {t("book.descAfter")}
          </p>
          {!isPlaceholder && (
            <p className="max-w-2xl text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {t("shelf.disclosure")}
            </p>
          )}
          {isPlaceholder && (
            <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
              {t("book.configNote")}
            </p>
          )}
        </div>

        <a
          href={SITE_CONFIG.book.affiliateUrl}
          target="_blank"
          rel="sponsored noopener noreferrer"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-500 dark:hover:bg-blue-400"
        >
          <span>{t("book.cta")}</span>
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    </section>
  );
}
