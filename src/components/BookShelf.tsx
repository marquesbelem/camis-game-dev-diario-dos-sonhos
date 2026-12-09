"use client";

import { BookOpen, ExternalLink, Library } from "lucide-react";
import { getPublishableShelves } from "@/config/bookshelf";
import { useI18n } from "@/i18n/I18nProvider";
import { CardCrestWatermark } from "./VisualProgressionLayer";

/**
 * Estante da Guilda — livros recomendados com link de afiliado Amazon.
 * Posicionada ao fim de páginas de conteúdo ("Para ir além"), nunca durante o fluxo
 * de registro. Clicar em um livro não concede XP nem altera a progressão.
 */
export function BookShelf() {
  const { t } = useI18n();
  const shelves = getPublishableShelves();

  if (shelves.length === 0) return null;

  return (
    <section
      aria-labelledby="estante-guilda-titulo"
      className="camis-surface-card relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8"
    >
      <CardCrestWatermark />
      <div className="relative z-10 space-y-5">
        <header className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-blue-700 dark:bg-sky-500/20 dark:text-sky-300">
            <Library className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("shelf.kicker")}</span>
          </div>
          <h2
            id="estante-guilda-titulo"
            className="tier-foil-title text-lg font-bold text-slate-900 dark:text-white sm:text-xl"
          >
            {t("shelf.title")}
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {t("shelf.intro")}
          </p>
        </header>

        {shelves.map((shelf) => (
          <div key={shelf.id} className="space-y-3">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {t(shelf.themeKey)}
            </h3>
            <ul className="grid gap-3 sm:grid-cols-2">
              {shelf.books.map((book) => (
                <li
                  key={book.id}
                  className="camis-subcard flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950/60"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 dark:bg-sky-500/20 dark:text-sky-300">
                      <BookOpen className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {book.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {book.author}
                      </p>
                    </div>
                  </div>
                  <dl className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <div>
                      <dt className="font-semibold text-slate-800 dark:text-slate-100">
                        {t("shelf.why")}
                      </dt>
                      <dd>{t(book.whyKey)}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-800 dark:text-slate-100">
                        {t("shelf.for")}
                      </dt>
                      <dd>{t(book.forKey)}</dd>
                    </div>
                  </dl>
                  <a
                    href={book.affiliateUrl}
                    target="_blank"
                    rel="sponsored noopener noreferrer"
                    className="mt-auto inline-flex items-center justify-center gap-2 self-start rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-500 dark:hover:bg-blue-400"
                  >
                    <span>{t("shelf.cta")}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <p className="rounded-2xl bg-slate-100 px-4 py-2.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {t("shelf.disclosure")}
        </p>
      </div>
    </section>
  );
}
