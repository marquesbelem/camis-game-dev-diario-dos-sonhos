"use client";

import Link from "next/link";
import { ArrowLeft, Compass, Layers, ShieldAlert, Sparkles } from "lucide-react";
import { BookAffiliateBanner } from "@/components/BookAffiliateBanner";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { PixSupportCard } from "@/components/PixSupportCard";
import { CardCrestWatermark } from "@/components/VisualProgressionLayer";
import { SITE_CONFIG } from "@/config/site";
import { useI18n } from "@/i18n/I18nProvider";
import {
  getClarityOptions,
  getConfirmationOptions,
  getEmotionOptions,
} from "@/lib/cec-scale";

export function CecGuideContent() {
  const { lang, t } = useI18n();
  const clarityOpts = getClarityOptions(lang);
  const emotionOpts = getEmotionOptions(lang);
  const confirmationOpts = getConfirmationOptions(lang);

  const faqItems = [
    { q: t("guidePage.faq1Q"), a: t("guidePage.faq1A") },
    { q: t("guidePage.faq2Q"), a: t("guidePage.faq2A") },
    { q: t("guidePage.faq3Q"), a: t("guidePage.faq3A") },
    { q: t("guidePage.faq4Q"), a: t("guidePage.faq4A") },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-8 px-4 py-8 sm:px-6">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t("guidePage.back")}</span>
          </Link>
        </div>

        <article className="space-y-8">
          <header className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
            <CardCrestWatermark />
            <div className="relative z-10">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-sky-300">
                <Sparkles className="h-3.5 w-3.5" />
                {t("guidePage.badge")}
              </span>
              <h1 className="tier-foil-title mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                {t("guidePage.title")}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                {t("guidePage.introBefore")}{" "}
                <strong>{SITE_CONFIG.book.title}</strong>
                {t("guidePage.introMiddle")}{" "}
                <strong>{SITE_CONFIG.book.author}</strong>
                {t("guidePage.introAfter")}
              </p>
            </div>
          </header>

          {/* Os 3 Pilares */}
          <section className="grid gap-4 md:grid-cols-3">
            <div className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="relative z-10">
                <h2 className="tier-foil-title text-base font-bold text-blue-700 dark:text-sky-300">
                  {t("guidePage.p1Title")}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t("guidePage.p1Desc")}
                </p>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {clarityOpts.map((o) => (
                    <li key={o.value}>
                      <strong>{o.value}:</strong> {o.label}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="relative z-10">
                <h2 className="tier-foil-title text-base font-bold text-blue-700 dark:text-sky-300">
                  {t("guidePage.p2Title")}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t("guidePage.p2Desc")}
                </p>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {emotionOpts.map((o) => (
                    <li key={o.value}>
                      <strong>{o.value}:</strong> {o.label}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="relative z-10">
                <h2 className="tier-foil-title text-base font-bold text-blue-700 dark:text-sky-300">
                  {t("guidePage.p3Title")}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t("guidePage.p3Desc")}
                </p>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {confirmationOpts.map((o) => (
                    <li key={o.value}>
                      <strong>{o.value}:</strong> {o.label}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Faixas de Interpretação */}
          <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="relative z-10">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-blue-600 dark:text-sky-400" />
                <h2 className="tier-foil-title text-lg font-bold text-slate-900 dark:text-white">
                  {t("guidePage.scaleTitle")}
                </h2>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="camis-subcard rounded-2xl bg-slate-50 p-4 dark:bg-slate-950">
                  <span className="font-display-num text-sm text-slate-700 dark:text-slate-300">
                    {t("guidePage.band1Pts")}
                  </span>
                  <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                    {t("guidePage.band1Title")}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {t("guidePage.band1Desc")}
                  </p>
                </div>
                <div className="camis-subcard rounded-2xl bg-amber-50/70 p-4 dark:bg-amber-950/30">
                  <span className="font-display-num text-sm text-amber-800 dark:text-amber-300">
                    {t("guidePage.band2Pts")}
                  </span>
                  <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                    {t("guidePage.band2Title")}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {t("guidePage.band2Desc")}
                  </p>
                </div>
                <div className="camis-subcard rounded-2xl bg-blue-50 p-4 dark:bg-blue-950/50">
                  <span className="font-display-num text-sm text-blue-700 dark:text-sky-300">
                    {t("guidePage.band3Pts")}
                  </span>
                  <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                    {t("guidePage.band3Title")}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {t("guidePage.band3Desc")}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Bússola dos 3 Cs + Ética */}
          <section className="grid gap-4 md:grid-cols-2">
            <div className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="relative z-10">
                <div className="flex items-center gap-2">
                  <Compass className="h-5 w-5 text-blue-600 dark:text-sky-400" />
                  <h2 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white">
                    {t("guidePage.compassTitle")}
                  </h2>
                </div>
                <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                  <li>
                    <strong>{t("guidePage.c1Label")}</strong>{" "}
                    {t("guidePage.c1Text")}
                  </li>
                  <li>
                    <strong>{t("guidePage.c2Label")}</strong>{" "}
                    {t("guidePage.c2Text")}
                  </li>
                  <li>
                    <strong>{t("guidePage.c3Label")}</strong>{" "}
                    {t("guidePage.c3Text")}
                  </li>
                </ul>
              </div>
            </div>

            <div className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="relative z-10">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-amber-500" />
                  <h2 className="tier-foil-title text-base font-bold text-slate-900 dark:text-white">
                    {t("guidePage.ethicsTitle")}
                  </h2>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {t("guidePage.ethicsBody")}
                </p>
              </div>
            </div>
          </section>

          {/* FAQ */}
          <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="relative z-10">
              <h2 className="tier-foil-title text-lg font-bold text-slate-900 dark:text-white">
                {t("guidePage.faqTitle")}
              </h2>
              <div className="mt-4 space-y-3">
                {faqItems.map((item) => (
                  <div
                    key={item.q}
                    className="camis-subcard rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <h3 className="relative z-10 text-sm font-bold text-slate-900 dark:text-white">
                      {item.q}
                    </h3>
                    <p className="relative z-10 mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.a}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <BookAffiliateBanner />
          <PixSupportCard />
        </article>
      </main>

      <Footer />
    </div>
  );
}
