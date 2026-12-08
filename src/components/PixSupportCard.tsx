"use client";

import { useState } from "react";
import { Check, Copy, Heart } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { useI18n } from "@/i18n/I18nProvider";
import { playSfx } from "@/lib/sound-effects";
import { useProgression } from "./ProgressionProvider";

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback abaixo
    }
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function PixSupportCard() {
  const { t } = useI18n();
  const { notifyPixCopied, showProgressionToast } = useProgression();
  const [copied, setCopied] = useState(false);

  async function handleCopyPix() {
    const ok = await copyTextWithFallback(SITE_CONFIG.pix.key);
    if (!ok) return;

    playSfx("moeda");
    notifyPixCopied();
    showProgressionToast(t("pix.toastCopied"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <section
      aria-labelledby="apoio-pix-titulo"
      className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <Heart className="h-3.5 w-3.5" />
            <span>{t("pix.badge")}</span>
          </div>
          <h2
            id="apoio-pix-titulo"
            className="tier-foil-title text-lg font-bold text-slate-900 dark:text-white"
          >
            {t("pix.title")}
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {t("pix.desc")}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t("pix.recipientLabel")}{" "}
            <strong className="text-slate-700 dark:text-slate-200">
              {SITE_CONFIG.pix.recipient}
            </strong>
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:items-end">
          <code className="camis-subcard select-all break-all rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-sky-300">
            {SITE_CONFIG.pix.key}
          </code>
          <button
            type="button"
            onClick={handleCopyPix}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                <span>{t("pix.copiedBtn")}</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>{t("pix.copyBtn")}</span>
              </>
            )}
          </button>
          <span className="sr-only" aria-live="polite">
            {copied ? t("pix.toastCopied") : ""}
          </span>
        </div>
      </div>
    </section>
  );
}
