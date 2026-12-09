"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useI18n } from "@/i18n/I18nProvider";
import { db } from "@/lib/db";
import {
  PRESTIGE_STEP,
  TIERS,
  computeGamificationStats,
  getTierIndexForXp,
  type CosmeticSlot,
  type GamificationBadge,
  type GamificationStats,
} from "@/lib/gamification";
import { playSfx } from "@/lib/sound-effects";
import type { DreamEntry } from "@/lib/types";
import { useTodayDateString } from "@/lib/use-today";

const PROG_STORAGE_KEY = "diario-sonhos-progression-v1";
const PROG_CHANGE_EVENT = "diario-sonhos-progression-change";

export type TierVisualScope =
  | "global-progressive-t0"
  | "global-milestones-t2-t4"
  | "avatar-only";

export const TIER_VISUAL_SCOPE: TierVisualScope = "global-milestones-t2-t4";

const FX_SCOPE_ATTR_MAP: Record<TierVisualScope, string> = {
  "global-progressive-t0": "global-t0",
  "global-milestones-t2-t4": "global-milestone",
  "avatar-only": "avatar-only",
};

/**
 * Versão da curva de XP. v1 = curva custom antiga (0/100/250/450/700/1000, +300 prestígio);
 * v2 = curva padrão Camis GameDev (0/100/300/700/1500/3000, +500 prestígio).
 */
const XP_CURVE_VERSION = 2;
const LEGACY_V1_THRESHOLDS = [0, 100, 250, 450, 700, 1000] as const;
const LEGACY_V1_PRESTIGE_STEP = 300;

/** Converte XP da curva v1 para a mesma posição relativa na curva atual (tiers nunca são perdidos). */
function migrateLegacyXp(oldXp: number): number {
  const newThresholds = TIERS.map((tier) => tier.minXp);
  const lastIdx = LEGACY_V1_THRESHOLDS.length - 1;
  if (oldXp >= LEGACY_V1_THRESHOLDS[lastIdx]) {
    const extra = oldXp - LEGACY_V1_THRESHOLDS[lastIdx];
    return Math.round(
      newThresholds[lastIdx] + (extra / LEGACY_V1_PRESTIGE_STEP) * PRESTIGE_STEP
    );
  }
  for (let i = 0; i < lastIdx; i += 1) {
    const lo = LEGACY_V1_THRESHOLDS[i];
    const hi = LEGACY_V1_THRESHOLDS[i + 1];
    if (oldXp < hi) {
      const ratio = (oldXp - lo) / (hi - lo);
      return Math.round(
        newThresholds[i] + ratio * (newThresholds[i + 1] - newThresholds[i])
      );
    }
  }
  return oldXp;
}

interface PersistedProgressionState {
  curveVersion: number;
  highWaterXp: number;
  pinnedTierIndex: number | null;
  lockedAtXp: number | null;
  cursorFx: boolean;
  equippedSlotOverrides: Partial<Record<"title" | "aura" | "crest", string | null>>;
  disabledCelebrations: string[];
}

const DEFAULT_PERSISTED: PersistedProgressionState = {
  curveVersion: XP_CURVE_VERSION,
  highWaterXp: 0,
  pinnedTierIndex: null,
  lockedAtXp: null,
  cursorFx: true,
  equippedSlotOverrides: {},
  disabledCelebrations: [],
};

let cachedRawStorage: string | null = "__init__";
let cachedParsedStorage: PersistedProgressionState = DEFAULT_PERSISTED;

function subscribeProgression(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(PROG_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(PROG_CHANGE_EVENT, callback);
  };
}

function getProgressionSnapshot(): PersistedProgressionState {
  if (typeof window === "undefined") return DEFAULT_PERSISTED;
  try {
    const raw = window.localStorage.getItem(PROG_STORAGE_KEY);
    if (raw === cachedRawStorage) return cachedParsedStorage;
    cachedRawStorage = raw;
    if (!raw) {
      cachedParsedStorage = DEFAULT_PERSISTED;
      return cachedParsedStorage;
    }
    const parsed = JSON.parse(raw) as Partial<PersistedProgressionState>;
    const isLegacyCurve = (Number(parsed.curveVersion) || 1) < XP_CURVE_VERSION;
    const storedHighWater = Math.max(0, Number(parsed.highWaterXp) || 0);
    cachedParsedStorage = {
      curveVersion: XP_CURVE_VERSION,
      highWaterXp: isLegacyCurve
        ? migrateLegacyXp(storedHighWater)
        : storedHighWater,
      pinnedTierIndex:
        typeof parsed.pinnedTierIndex === "number" &&
        Number.isInteger(parsed.pinnedTierIndex) &&
        parsed.pinnedTierIndex >= 0 &&
        parsed.pinnedTierIndex < TIERS.length
          ? parsed.pinnedTierIndex
          : null,
      lockedAtXp:
        typeof parsed.lockedAtXp === "number" && parsed.lockedAtXp >= 0
          ? isLegacyCurve
            ? migrateLegacyXp(parsed.lockedAtXp)
            : parsed.lockedAtXp
          : null,
      cursorFx: parsed.cursorFx !== false,
      equippedSlotOverrides: parsed.equippedSlotOverrides || {},
      disabledCelebrations: Array.isArray(parsed.disabledCelebrations)
        ? parsed.disabledCelebrations
        : [],
    };
    return cachedParsedStorage;
  } catch {
    return DEFAULT_PERSISTED;
  }
}

function getServerProgressionSnapshot(): PersistedProgressionState {
  return DEFAULT_PERSISTED;
}

function writeProgressionStorage(next: PersistedProgressionState) {
  try {
    const serialized = JSON.stringify(next);
    cachedRawStorage = serialized;
    cachedParsedStorage = next;
    window.localStorage.setItem(PROG_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(new Event(PROG_CHANGE_EVENT));
}

export interface FloatingXpPill {
  id: number;
  text: string;
  x: number;
  y: number;
  isFoil: boolean;
}

export interface TierUpCeremony {
  prevTierIndex: number;
  nextTierIndex: number;
}

export interface ActiveCosmetics {
  unlocked: GamificationBadge[];
  bestBySlot: Partial<Record<CosmeticSlot, GamificationBadge>>;
  activeIds: Set<string>;
}

interface ProgressionContextValue {
  dreams: DreamEntry[];
  stats: GamificationStats;
  unlockedTierIndex: number;
  activeTierIndex: number;
  isXpLocked: boolean;
  cursorFx: boolean;
  activeCosmetics: ActiveCosmetics;
  mascotSpeech: { key: string; vars?: Record<string, string | number> };
  toastMessage: string;
  xpPulse: boolean;
  floatingPills: FloatingXpPill[];
  tierUpCeremony: TierUpCeremony | null;
  confettiEvent: { id: number; tierIndex: number; useSymbols: boolean } | null;
  selectTier: (targetIdx: number) => void;
  toggleAchievement: (badgeId: string) => void;
  toggleCursorFx: () => void;
  triggerMascotSpeech: (
    key: string,
    vars?: Record<string, string | number>
  ) => void;
  cycleMascotTip: () => void;
  notifyPixCopied: () => void;
  celebrateXpGain: (
    deltaXp: number,
    origin?: { x: number; y: number },
    tierUp?: { prevTierIndex: number; nextTierIndex: number }
  ) => void;
  closeTierModal: () => void;
  showProgressionToast: (msg: string) => void;
}

const ProgressionContext = createContext<ProgressionContextValue | null>(null);

export function ProgressionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  const todayStr = useTodayDateString();
  const persisted = useSyncExternalStore(
    subscribeProgression,
    getProgressionSnapshot,
    getServerProgressionSnapshot
  );

  const dreams = useLiveQuery(
    () => db.dreams.orderBy("dreamDate").reverse().toArray(),
    [],
    [] as DreamEntry[]
  );

  const [mascotSpeech, setMascotSpeech] = useState<{
    key: string;
    vars?: Record<string, string | number>;
  }>({ key: "prog.m_welcome" });
  const [tipCounter, setTipCounter] = useState(0);
  const [toastMessage, setToastMessage] = useState("");
  const [xpPulse, setXpPulse] = useState(false);
  const [floatingPills, setFloatingPills] = useState<FloatingXpPill[]>([]);
  const [tierUpCeremony, setTierUpCeremony] = useState<TierUpCeremony | null>(
    null
  );
  const [confettiEvent, setConfettiEvent] = useState<{
    id: number;
    tierIndex: number;
    useSymbols: boolean;
  } | null>(null);

  const effectiveHighWater = useMemo(() => {
    if (
      persisted.pinnedTierIndex !== null &&
      persisted.lockedAtXp !== null
    ) {
      return persisted.lockedAtXp;
    }
    return persisted.highWaterXp;
  }, [persisted]);

  const rawStats = useMemo(
    () => computeGamificationStats(dreams, todayStr, effectiveHighWater),
    [dreams, todayStr, effectiveHighWater]
  );

  const isXpLocked = useMemo(() => {
    const unlockedIdx = getTierIndexForXp(rawStats.xp);
    return (
      persisted.pinnedTierIndex !== null &&
      persisted.pinnedTierIndex < unlockedIdx
    );
  }, [persisted.pinnedTierIndex, rawStats.xp]);

  // Atualiza highWaterXp monotonicamente quando XP não está travado
  useEffect(() => {
    if (isXpLocked) return;
    if (rawStats.rawXp > persisted.highWaterXp) {
      writeProgressionStorage({
        ...persisted,
        highWaterXp: rawStats.rawXp,
      });
    }
  }, [isXpLocked, rawStats.rawXp, persisted]);

  const unlockedTierIndex = rawStats.tierIndex;
  const activeTierIndex = isXpLocked
    ? (persisted.pinnedTierIndex as number)
    : unlockedTierIndex;

  // Sincroniza atributos visuais no document.body (contrato xp-tiers.md)
  useEffect(() => {
    const tier = TIERS[activeTierIndex] ?? TIERS[0];
    const body = document.body;
    body.dataset.tier = String(activeTierIndex);
    body.dataset.fxScope = FX_SCOPE_ATTR_MAP[TIER_VISUAL_SCOPE];
    body.dataset.cursorFx = String(persisted.cursorFx);
    body.dataset.goal = rawStats.goalState;
    body.style.setProperty("--tier-primary", tier.colors[0]);
    body.style.setProperty("--tier-secondary", tier.colors[1]);
    body.style.setProperty("--tier-tertiary", tier.colors[2]);
    body.style.setProperty("--tier-spark", tier.spark);
    body.style.setProperty("--tier-glow", tier.glow);
    body.style.setProperty("--tier-glow-strong", tier.glowStrong);
  }, [activeTierIndex, persisted.cursorFx, rawStats.goalState]);

  const activeCosmetics = useMemo<ActiveCosmetics>(() => {
    const unlocked = rawStats.badges.filter((b) => b.unlocked);
    const bestBySlot: Partial<Record<CosmeticSlot, GamificationBadge>> = {};
    const activeIds = new Set<string>();

    (["title", "aura", "crest"] as const).forEach((slot) => {
      const slotUnlocked = unlocked.filter((b) => b.slot === slot);
      if (slotUnlocked.length === 0) return;
      const override = persisted.equippedSlotOverrides?.[slot];
      if (override === null) return;

      let chosen =
        typeof override === "string"
          ? slotUnlocked.find((b) => b.id === override)
          : undefined;
      if (!chosen) {
        chosen = slotUnlocked.reduce((best, cur) =>
          cur.rank > best.rank ? cur : best
        );
      }
      bestBySlot[slot] = chosen;
      activeIds.add(chosen.id);
    });

    const disabledSet = new Set(persisted.disabledCelebrations || []);
    unlocked
      .filter((b) => b.slot === "celebration" && !disabledSet.has(b.id))
      .forEach((b) => {
        activeIds.add(b.id);
        if (!bestBySlot.celebration || b.rank > bestBySlot.celebration.rank) {
          bestBySlot.celebration = b;
        }
      });

    return { unlocked, bestBySlot, activeIds };
  }, [
    rawStats.badges,
    persisted.equippedSlotOverrides,
    persisted.disabledCelebrations,
  ]);

  const showProgressionToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? "" : cur));
    }, 3200);
  }, []);

  const triggerMascotSpeech = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      setMascotSpeech({ key, vars });
    },
    []
  );

  const cycleMascotTip = useCallback(() => {
    playSfx("clique");
    const keys = ["prog.m_pet1", "prog.m_pet2", "prog.m_pet3"];
    const nextIdx = tipCounter % keys.length;
    setTipCounter((c) => c + 1);
    setMascotSpeech({ key: keys[nextIdx] });
  }, [tipCounter]);

  const notifyPixCopied = useCallback(() => {
    setMascotSpeech({ key: "prog.m_pixThanks" });
  }, []);

  const selectTier = useCallback(
    (targetIdx: number) => {
      const targetTier = TIERS[targetIdx];
      if (!targetTier) return;
      const targetName = t(`prog.tier_${targetIdx}`);

      if (targetIdx > unlockedTierIndex) {
        playSfx("clique");
        showProgressionToast(
          t("prog.toastTierLockedNeedXp", {
            xp: targetTier.minXp,
            tier: targetName,
          })
        );
        return;
      }

      const maxTierName = t(`prog.tier_${unlockedTierIndex}`);
      if (targetIdx === unlockedTierIndex) {
        const wasLocked = isXpLocked;
        writeProgressionStorage({
          ...persisted,
          highWaterXp: Math.max(persisted.highWaterXp, rawStats.rawXp),
          pinnedTierIndex: null,
          lockedAtXp: null,
        });
        if (wasLocked) {
          playSfx("toggle_on");
          setMascotSpeech({
            key: "prog.m_tierResumed",
            vars: { tier: maxTierName },
          });
          showProgressionToast(
            t("prog.toastTierResumed", { tier: maxTierName })
          );
        } else {
          playSfx("clique");
        }
      } else {
        writeProgressionStorage({
          ...persisted,
          pinnedTierIndex: targetIdx,
          lockedAtXp: persisted.lockedAtXp ?? rawStats.xp,
        });
        playSfx("toggle_off");
        setMascotSpeech({
          key: "prog.m_tierPinned",
          vars: { tier: targetName, maxTier: maxTierName },
        });
        showProgressionToast(
          t("prog.toastTierPinned", { tier: targetName, maxTier: maxTierName })
        );
      }
    },
    [
      unlockedTierIndex,
      isXpLocked,
      persisted,
      rawStats.rawXp,
      rawStats.xp,
      t,
      showProgressionToast,
    ]
  );

  const toggleAchievement = useCallback(
    (badgeId: string) => {
      const badge = rawStats.badges.find((b) => b.id === badgeId);
      if (!badge) return;
      const badgeTitle = t(badge.titleKey);
      if (!badge.unlocked) {
        playSfx("clique");
        showProgressionToast(
          t("prog.toastAchStillLocked", { desc: t(badge.descriptionKey) })
        );
        return;
      }

      if (badge.slot === "celebration") {
        const disabled = persisted.disabledCelebrations || [];
        const isDisabled = disabled.includes(badge.id);
        const nextDisabled = isDisabled
          ? disabled.filter((id) => id !== badge.id)
          : [...disabled, badge.id];
        writeProgressionStorage({
          ...persisted,
          disabledCelebrations: nextDisabled,
        });
        playSfx(isDisabled ? "toggle_on" : "toggle_off");
        showProgressionToast(
          t(isDisabled ? "prog.toastAchEnabled" : "prog.toastAchDisabled", {
            name: badgeTitle,
          })
        );
      } else {
        const currentlyActive = activeCosmetics.activeIds.has(badge.id);
        writeProgressionStorage({
          ...persisted,
          equippedSlotOverrides: {
            ...(persisted.equippedSlotOverrides || {}),
            [badge.slot]: currentlyActive ? null : badge.id,
          },
        });
        playSfx(currentlyActive ? "toggle_off" : "toggle_on");
        showProgressionToast(
          t(
            currentlyActive ? "prog.toastAchDisabled" : "prog.toastAchEnabled",
            { name: badgeTitle }
          )
        );
      }
    },
    [rawStats.badges, persisted, activeCosmetics.activeIds, t, showProgressionToast]
  );

  const toggleCursorFx = useCallback(() => {
    const next = !persisted.cursorFx;
    playSfx(next ? "toggle_on" : "toggle_off");
    writeProgressionStorage({
      ...persisted,
      cursorFx: next,
    });
  }, [persisted]);

  const celebrateXpGain = useCallback(
    (
      deltaXp: number,
      origin?: { x: number; y: number },
      tierUp?: { prevTierIndex: number; nextTierIndex: number }
    ) => {
      if (deltaXp > 0 && !isXpLocked) {
        const isFoil = activeCosmetics.activeIds.has("mestre-discernimento");
        const id = Date.now() + Math.floor(Math.random() * 1000);
        const x =
          origin?.x ??
          (typeof window !== "undefined" ? window.innerWidth / 2 : 200);
        const y =
          origin?.y ??
          (typeof window !== "undefined" ? window.innerHeight * 0.4 : 200);

        setFloatingPills((prev) => [
          ...prev,
          { id, text: `+${deltaXp} XP`, x, y, isFoil },
        ]);
        setTimeout(() => {
          setFloatingPills((prev) => prev.filter((p) => p.id !== id));
        }, 1000);

        setXpPulse(true);
        setTimeout(() => setXpPulse(false), 750);
      }

      if (tierUp && tierUp.nextTierIndex > tierUp.prevTierIndex && !isXpLocked) {
        playSfx("level_up");
        setMascotSpeech({
          key: "prog.m_tierUp",
          vars: { tier: t(`prog.tier_${tierUp.nextTierIndex}`) },
        });
        setTierUpCeremony(tierUp);
        setConfettiEvent({
          id: Date.now(),
          tierIndex: tierUp.nextTierIndex,
          useSymbols: activeCosmetics.activeIds.has("ascensao-ouro"),
        });
      } else if (deltaXp > 0 && !isXpLocked) {
        setMascotSpeech({ key: "prog.m_xpGain", vars: { xp: deltaXp } });
      }
    },
    [isXpLocked, activeCosmetics.activeIds, t]
  );

  const closeTierModal = useCallback(() => {
    playSfx("clique");
    setTierUpCeremony(null);
  }, []);

  return (
    <ProgressionContext.Provider
      value={{
        dreams,
        stats: rawStats,
        unlockedTierIndex,
        activeTierIndex,
        isXpLocked,
        cursorFx: persisted.cursorFx,
        activeCosmetics,
        mascotSpeech,
        toastMessage,
        xpPulse,
        floatingPills,
        tierUpCeremony,
        confettiEvent,
        selectTier,
        toggleAchievement,
        toggleCursorFx,
        triggerMascotSpeech,
        cycleMascotTip,
        notifyPixCopied,
        celebrateXpGain,
        closeTierModal,
        showProgressionToast,
      }}
    >
      {children}
    </ProgressionContext.Provider>
  );
}

export function useProgression() {
  const ctx = useContext(ProgressionContext);
  if (!ctx) {
    throw new Error("useProgression must be used inside ProgressionProvider");
  }
  return ctx;
}
