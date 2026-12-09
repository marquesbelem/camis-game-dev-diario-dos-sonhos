"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { ArrowRight, Sparkles, X } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { TIERS } from "@/lib/gamification";
import { MascotSvg } from "./MascotSvg";
import { useProgression } from "./ProgressionProvider";

export function CardCrestWatermark() {
  const { activeCosmetics } = useProgression();
  const crestBadge = activeCosmetics.bestBySlot.crest;
  if (!crestBadge) return null;

  return (
    <Image
      src={crestBadge.crestSrc}
      alt=""
      width={56}
      height={56}
      aria-hidden="true"
      className="camis-card-crest"
    />
  );
}

export function VisualProgressionLayer() {
  const { t } = useI18n();
  const {
    activeTierIndex,
    cursorFx,
    floatingPills,
    tierUpCeremony,
    confettiEvent,
    toastMessage,
    closeTierModal,
  } = useProgression();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const followerRef = useRef<HTMLDivElement | null>(null);

  // 1. Delegação global única de pointer para --spot-x / --spot-y em cards e subcards
  useEffect(() => {
    function handlePointerMove(e: PointerEvent) {
      let el = e.target as HTMLElement | null;
      while (el && el !== document.body) {
        if (
          el.classList.contains("camis-surface-card") ||
          el.classList.contains("camis-subcard") ||
          el.classList.contains("camis-hero-card")
        ) {
          const rect = el.getBoundingClientRect();
          el.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
          el.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
        }
        el = el.parentElement;
      }

      if (followerRef.current && cursorFx && e.pointerType === "mouse") {
        followerRef.current.style.transform = `translate3d(${e.clientX + 20}px, ${e.clientY + 20}px, 0)`;
        followerRef.current.style.opacity = "1";
      }
    }

    function handlePointerLeave() {
      if (followerRef.current) {
        followerRef.current.style.opacity = "0";
      }
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handlePointerLeave);
    };
  }, [cursorFx]);

  // 2. Confete estrelado na paleta do novo Tier ao subir de nível
  useEffect(() => {
    if (!confettiEvent) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const tier = TIERS[confettiEvent.tierIndex] ?? TIERS[0];
    const palette = [...tier.colors, tier.spark, "#FDE047", "#00A1E0"];
    const shapes = ["+", "[ ]", "★", "✦", "X"];
    const cx = canvas.width / 2;
    const cy = canvas.height * 0.34;

    const particles = Array.from({ length: 75 }, () => ({
      x: cx,
      y: cy,
      vx: (Math.random() - 0.5) * 14,
      vy: Math.random() * -12 - 2,
      size: 5 + Math.random() * 5,
      color: palette[Math.floor(Math.random() * palette.length)],
      sym: shapes[Math.floor(Math.random() * shapes.length)],
    }));

    let frame = 0;
    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.32;
        ctx.save();
        ctx.fillStyle = p.color;
        if (confettiEvent.useSymbols) {
          ctx.font = `bold ${Math.round(p.size * 1.6)}px sans-serif`;
          ctx.fillText(p.sym, p.x, p.y);
        } else {
          ctx.fillRect(p.x, p.y, p.size, p.size);
        }
        ctx.restore();
      }
      if (++frame < 95) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [confettiEvent]);

  // 3. Fechar modal de Tier-Up com Escape
  useEffect(() => {
    if (!tierUpCeremony) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeTierModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [tierUpCeremony, closeTierModal]);

  const companionCount = activeTierIndex >= 4 ? 3 : activeTierIndex >= 2 ? 2 : 1;

  return (
    <>
      {/* Fundo ambiente sutil evolutivo (orbes discretos) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="absolute -left-28 -top-28 h-96 w-96 rounded-full blur-[110px] transition-opacity duration-700"
          style={{
            background: "var(--tier-secondary)",
            opacity: activeTierIndex >= 4 ? 0.22 : activeTierIndex >= 2 ? 0.14 : 0.08,
          }}
        />
        <div
          className="absolute -bottom-28 -right-24 h-96 w-96 rounded-full blur-[110px] transition-opacity duration-700"
          style={{
            background: "var(--tier-tertiary)",
            opacity: activeTierIndex >= 4 ? 0.22 : activeTierIndex >= 2 ? 0.14 : 0.08,
          }}
        />
      </div>

      {/* Mini-Avatares no cursor (pointer-events-none, oculto se cursorFx=false ou reduced-motion) */}
      {cursorFx && (
        <div
          ref={followerRef}
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-40 hidden items-center gap-1 opacity-0 transition-opacity duration-200 md:flex motion-reduce:hidden"
        >
          {Array.from({ length: companionCount }).map((_, idx) => {
            const stage = Math.max(0, activeTierIndex - idx);
            const size = idx === 0 ? 26 : 20;
            return (
              <div
                key={idx}
                style={{ width: size, height: size }}
                className="drop-shadow-sm"
              >
                <MascotSvg stage={stage} />
              </div>
            );
          })}
        </div>
      )}

      {/* Pílulas flutuantes +XP */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      >
        {floatingPills.map((pill) => (
          <span
            key={pill.id}
            style={{ left: pill.x, top: pill.y }}
            className={`camis-float-xp fixed inline-flex items-center rounded-full px-3.5 py-1 text-xs font-extrabold shadow-md ${
              pill.isFoil
                ? "bg-gradient-to-r from-amber-400 via-cyan-300 to-fuchsia-400 text-slate-950"
                : "bg-blue-600 text-white dark:bg-sky-400 dark:text-slate-950"
            }`}
          >
            {pill.text}
          </span>
        ))}
      </div>

      {/* Canvas de Confete */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 h-full w-full"
      />

      {/* Toast de Progressão / Conquistas */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 w-[min(92vw,28rem)] -translate-x-1/2 rounded-2xl border border-blue-200 bg-white/95 px-4 py-3 text-center text-xs font-bold text-slate-900 shadow-lg backdrop-blur-md dark:border-sky-500/40 dark:bg-slate-900/95 dark:text-sky-200 sm:bottom-6"
        >
          {toastMessage}
        </div>
      )}

      {/* Modal de Cerimônia de Subida de Tier (Antes → Depois) */}
      {tierUpCeremony && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tier-up-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeTierModal();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
        >
          <div className="camis-surface-card relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              onClick={closeTierModal}
              aria-label={t("prog.modalClose")}
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950/70 dark:text-sky-300">
              <Sparkles className="h-3.5 w-3.5" />
              {t("prog.modalKicker")}
            </span>

            <h2
              id="tier-up-modal-title"
              className="tier-foil-title mt-3 text-xl font-extrabold text-slate-900 dark:text-white"
            >
              {t("prog.modalTitle", {
                tier: t(`prog.tier_${tierUpCeremony.nextTierIndex}`),
              })}
            </h2>

            <div className="mt-5 flex items-center justify-center gap-4">
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {t("prog.modalBefore")}
                </span>
                <div className="h-16 w-16 rounded-2xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-950">
                  <MascotSvg stage={tierUpCeremony.prevTierIndex} />
                </div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  {t(`prog.tier_${tierUpCeremony.prevTierIndex}`)}
                </span>
              </div>

              <ArrowRight className="h-5 w-5 text-blue-600 dark:text-sky-400" />

              <div className="flex flex-col items-center gap-1.5">
                <span className="text-[11px] font-semibold text-blue-600 dark:text-sky-400">
                  {t("prog.modalAfter")}
                </span>
                <div className="h-20 w-20 rounded-2xl border-2 border-blue-400 bg-blue-50/60 p-2 shadow-md dark:border-sky-400 dark:bg-blue-950/50">
                  <MascotSvg stage={tierUpCeremony.nextTierIndex} />
                </div>
                <span className="text-xs font-extrabold text-blue-700 dark:text-sky-300">
                  {t(`prog.tier_${tierUpCeremony.nextTierIndex}`)}
                </span>
              </div>
            </div>

            <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:bg-slate-950 dark:text-slate-300">
              {t("prog.modalLayer", {
                layer: t(`prog.layer_${tierUpCeremony.nextTierIndex}`),
              })}
            </p>

            <button
              type="button"
              onClick={closeTierModal}
              className="mt-5 w-full rounded-full bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
            >
              {t("prog.modalClose")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
