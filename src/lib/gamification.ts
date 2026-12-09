import { classifyCecScore } from "./cec-scale";
import type { DreamEntry } from "./types";

export type CosmeticSlot = "title" | "aura" | "crest" | "celebration";

export interface TierDefinition {
  index: number;
  id: "bronze" | "silver" | "gold" | "platinum" | "diamond" | "legend";
  minXp: number;
  colors: readonly [string, string, string];
  spark: string;
  glow: string;
  glowStrong: string;
  symbolLight: string;
  symbolDark: string;
}

export const PRESTIGE_STEP = 500;
export const SUBLEVELS_PER_TIER = 4;

export const TIERS: readonly TierDefinition[] = [
  {
    index: 0,
    id: "bronze",
    minXp: 0,
    colors: ["#C2410C", "#F59E0B", "#FDBA74"],
    spark: "#FDE047",
    glow: "rgba(245, 158, 11, 0.28)",
    glowStrong: "rgba(245, 158, 11, 0.50)",
    symbolLight: "/brand/simbolo-mais-amarelo.png",
    symbolDark: "/brand/simbolo-mais-branco.png",
  },
  {
    index: 1,
    id: "silver",
    minXp: 100,
    colors: ["#3B82F6", "#38BDF8", "#C4B5FD"],
    spark: "#E0F2FE",
    glow: "rgba(56, 189, 248, 0.34)",
    glowStrong: "rgba(56, 189, 248, 0.58)",
    symbolLight: "/brand/simbolo-colchete-azul.png",
    symbolDark: "/brand/simbolo-colchete-branco.png",
  },
  {
    index: 2,
    id: "gold",
    minXp: 300,
    colors: ["#D97706", "#FACC15", "#FB7185"],
    spark: "#FEF08A",
    glow: "rgba(250, 204, 21, 0.38)",
    glowStrong: "rgba(250, 204, 21, 0.64)",
    symbolLight: "/brand/simbolo-estrela-amarela.png",
    symbolDark: "/brand/simbolo-estrela-amarela.png",
  },
  {
    index: 3,
    id: "platinum",
    minXp: 700,
    colors: ["#06B6D4", "#38BDF8", "#A855F7"],
    spark: "#A5F3FC",
    glow: "rgba(6, 182, 212, 0.40)",
    glowStrong: "rgba(168, 85, 247, 0.62)",
    symbolLight: "/brand/simbolo-x-azul.png",
    symbolDark: "/brand/simbolo-x-branco.png",
  },
  {
    index: 4,
    id: "diamond",
    minXp: 1500,
    colors: ["#06B6D4", "#6366F1", "#EC4899"],
    spark: "#F5D0FE",
    glow: "rgba(99, 102, 241, 0.44)",
    glowStrong: "rgba(236, 72, 153, 0.66)",
    symbolLight: "/brand/simbolo-estrela-azul.png",
    symbolDark: "/brand/simbolo-estrela-azul.png",
  },
  {
    index: 5,
    id: "legend",
    minXp: 3000,
    colors: ["#F59E0B", "#22D3EE", "#EC4899"],
    spark: "#FDE047",
    glow: "rgba(168, 85, 247, 0.48)",
    glowStrong: "rgba(34, 211, 238, 0.72)",
    symbolLight: "/brand/simbolo-estrela-roxa.png",
    symbolDark: "/brand/simbolo-estrela-amarela.png",
  },
] as const;

export interface GamificationBadge {
  id: string;
  slot: CosmeticSlot;
  rank: 1 | 2;
  titleKey: string;
  descriptionKey: string;
  progressKey: string;
  progressCur: number;
  iconSrc: string;
  crestSrc: string;
  unlocked: boolean;
  progressPct: number;
}

export interface SymbolStat {
  symbol: string;
  count: number;
}

export interface FeelingStat {
  feeling: string;
  count: number;
}

export type GoalState = "normal" | "near" | "imminent";

export interface GamificationStats {
  totalDreams: number;
  rawXp: number;
  xp: number;
  level: number;
  levelTitleKey: string;
  tierIndex: number;
  subLevel: number;
  tierProgressPct: number;
  levelProgressPct: number;
  nextLevelXp: number;
  xpRemainingToNext: number;
  goalState: GoalState;
  prestigeStars: number;
  currentStreak: number;
  bestStreak: number;
  uniqueSymbolsCount: number;
  reviewedCount: number;
  cecDistribution: {
    comum: number;
    observacao: number;
    espiritual: number;
  };
  topSymbols: SymbolStat[];
  topFeelings: FeelingStat[];
  pendingReviewDreams: DreamEntry[];
  badges: GamificationBadge[];
}

const LEVEL_TITLES = [
  { minXp: 0, level: 1, titleKey: "prog.level_1" },
  { minXp: 100, level: 2, titleKey: "prog.level_2" },
  { minXp: 300, level: 3, titleKey: "prog.level_3" },
  { minXp: 700, level: 4, titleKey: "prog.level_4" },
  { minXp: 1500, level: 5, titleKey: "prog.level_5" },
  { minXp: 3000, level: 6, titleKey: "prog.level_6" },
] as const;

export function getTierIndexForXp(xp: number): number {
  let idx = 0;
  for (let i = 0; i < TIERS.length; i += 1) {
    if (xp >= TIERS[i].minXp) {
      idx = i;
    }
  }
  return idx;
}

export function getPrestigeStarsForXp(xp: number): number {
  const legendMin = TIERS[TIERS.length - 1].minXp;
  return xp >= legendMin ? Math.floor((xp - legendMin) / PRESTIGE_STEP) : 0;
}

function parseDateDays(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return 0;
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function isPendingSevenDayReview(
  dream: DreamEntry,
  todayStr?: string
): boolean {
  if (dream.reviewedAt || !todayStr) return false;
  const ageDays = parseDateDays(todayStr) - parseDateDays(dream.dreamDate);
  // Destaca sonhos com pelo menos 3 dias ou nota CEC intermediária sem revisão
  const category = classifyCecScore(dream.cecTotal).category;
  return ageDays >= 3 && (dream.confirmation === 0 || category === "observacao");
}

export function computeGamificationStats(
  dreams: DreamEntry[],
  todayStr?: string,
  highWaterXp = 0
): GamificationStats {
  const totalDreams = dreams.length;
  const todayEpoch = todayStr ? parseDateDays(todayStr) : 0;

  let rawXp = 0;
  let reviewedCount = 0;
  let hasMaxClarity = false;

  const cecDistribution = { comum: 0, observacao: 0, espiritual: 0 };
  const symbolCounts = new Map<string, number>();
  const feelingCounts = new Map<string, number>();
  const uniqueDates = new Set<number>();

  for (const dream of dreams) {
    rawXp += 30; // Registro base
    if (dream.symbols.length > 0 || dream.virtueConnection?.trim()) {
      rawXp += 15; // Mapeamento simbólico (3 Cs)
    }
    if (dream.reviewedAt || dream.confirmation > 0) {
      rawXp += 25; // Revisão / Confirmação
      reviewedCount += 1;
    }
    if (dream.clarity === 5) {
      hasMaxClarity = true;
    }

    const cls = classifyCecScore(dream.cecTotal);
    cecDistribution[cls.category] += 1;

    for (const rawSym of dream.symbols) {
      const clean = rawSym.trim().toLowerCase();
      if (!clean) continue;
      symbolCounts.set(clean, (symbolCounts.get(clean) || 0) + 1);
    }

    for (const feeling of dream.wakeFeelings) {
      const clean = feeling.trim();
      if (!clean) continue;
      feelingCounts.set(clean, (feelingCounts.get(clean) || 0) + 1);
    }

    const epoch = parseDateDays(dream.dreamDate);
    if (epoch > 0) uniqueDates.add(epoch);
  }

  // Monotonicidade: XP nunca diminui e tiers nunca são perdidos
  const xp = Math.max(rawXp, highWaterXp);

  // Cálculo de Streaks (dias seguidos)
  const sortedDays = Array.from(uniqueDates).sort((a, b) => a - b);
  let bestStreak = 0;
  let run = 0;
  for (let i = 0; i < sortedDays.length; i += 1) {
    if (i === 0 || sortedDays[i] === sortedDays[i - 1] + 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
  }

  let currentStreak = 0;
  if (sortedDays.length > 0 && todayEpoch > 0) {
    const lastDay = sortedDays[sortedDays.length - 1];
    if (todayEpoch - lastDay <= 1) {
      currentStreak = 1;
      for (let i = sortedDays.length - 2; i >= 0; i -= 1) {
        if (sortedDays[i + 1] - sortedDays[i] === 1) {
          currentStreak += 1;
        } else {
          break;
        }
      }
    }
  }

  const tierIndex = getTierIndexForXp(xp);
  const currentTier = TIERS[tierIndex];
  const nextTier = TIERS[tierIndex + 1];
  const prestigeStars = getPrestigeStarsForXp(xp);

  const currentLevelInfo = LEVEL_TITLES[tierIndex] ?? LEVEL_TITLES[0];
  const nextLevelXp = nextTier
    ? nextTier.minXp
    : currentTier.minXp + (prestigeStars + 1) * PRESTIGE_STEP;

  const baseTierXp = nextTier
    ? currentTier.minXp
    : currentTier.minXp + prestigeStars * PRESTIGE_STEP;

  const span = Math.max(1, nextLevelXp - baseTierXp);
  const tierProgressPct = Math.min(
    100,
    Math.max(0, Math.round(((xp - baseTierXp) / span) * 100))
  );
  const xpRemainingToNext = Math.max(0, nextLevelXp - xp);

  const subLevel = Math.min(
    SUBLEVELS_PER_TIER,
    Math.max(1, Math.floor((tierProgressPct / 100) * SUBLEVELS_PER_TIER) + 1)
  );

  const goalState: GoalState =
    tierProgressPct >= 90
      ? "imminent"
      : tierProgressPct >= 75
        ? "near"
        : "normal";

  const topSymbols: SymbolStat[] = Array.from(symbolCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([symbol, count]) => ({ symbol, count }));

  const topFeelings: FeelingStat[] = Array.from(feelingCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([feeling, count]) => ({ feeling, count }));

  const pendingReviewDreams = dreams.filter((d) =>
    isPendingSevenDayReview(d, todayStr)
  );

  const uniqueSymbolsCount = symbolCounts.size;

  const badges: GamificationBadge[] = [
    {
      id: "primeiro-portal",
      slot: "title",
      rank: 1,
      titleKey: "prog.ach_primeiro-portal_t",
      descriptionKey: "prog.ach_primeiro-portal_d",
      progressKey: "prog.ach_progress_dreams",
      progressCur: Math.min(totalDreams, 1),
      iconSrc: "/brand/simbolo-mais-azul.png",
      crestSrc: "/brand/simbolo-mais-azul.png",
      unlocked: totalDreams >= 1 || xp >= 30,
      progressPct: totalDreams >= 1 || xp >= 30 ? 100 : 0,
    },
    {
      id: "alta-nitidez",
      slot: "title",
      rank: 2,
      titleKey: "prog.ach_alta-nitidez_t",
      descriptionKey: "prog.ach_alta-nitidez_d",
      progressKey: hasMaxClarity
        ? "prog.ach_progress_clarityDone"
        : "prog.ach_progress_clarity",
      progressCur: hasMaxClarity ? 1 : 0,
      iconSrc: "/brand/simbolo-colchete-roxo.png",
      crestSrc: "/brand/simbolo-colchete-roxo.png",
      unlocked: hasMaxClarity,
      progressPct: hasMaxClarity ? 100 : 0,
    },
    {
      id: "chama-manha",
      slot: "aura",
      rank: 1,
      titleKey: "prog.ach_chama-manha_t",
      descriptionKey: "prog.ach_chama-manha_d",
      progressKey: "prog.ach_progress_streak3",
      progressCur: Math.min(bestStreak, 3),
      iconSrc: "/brand/simbolo-estrela-amarela.png",
      crestSrc: "/brand/simbolo-estrela-amarela.png",
      unlocked: bestStreak >= 3,
      progressPct: Math.min(100, Math.round((bestStreak / 3) * 100)),
    },
    {
      id: "guardiao-semana",
      slot: "aura",
      rank: 2,
      titleKey: "prog.ach_guardiao-semana_t",
      descriptionKey: "prog.ach_guardiao-semana_d",
      progressKey: "prog.ach_progress_streak7",
      progressCur: Math.min(bestStreak, 7),
      iconSrc: "/brand/simbolo-estrela-roxa.png",
      crestSrc: "/brand/simbolo-estrela-roxa.png",
      unlocked: bestStreak >= 7,
      progressPct: Math.min(100, Math.round((bestStreak / 7) * 100)),
    },
    {
      id: "ciclo-confirmacao",
      slot: "crest",
      rank: 1,
      titleKey: "prog.ach_ciclo-confirmacao_t",
      descriptionKey: "prog.ach_ciclo-confirmacao_d",
      progressKey: "prog.ach_progress_review",
      progressCur: Math.min(reviewedCount, 1),
      iconSrc: "/brand/simbolo-colchete-azul.png",
      crestSrc: "/brand/simbolo-colchete-azul.png",
      unlocked: reviewedCount >= 1,
      progressPct: reviewedCount >= 1 ? 100 : 0,
    },
    {
      id: "cartografo-onirico",
      slot: "crest",
      rank: 2,
      titleKey: "prog.ach_cartografo-onirico_t",
      descriptionKey: "prog.ach_cartografo-onirico_d",
      progressKey: "prog.ach_progress_symbols",
      progressCur: Math.min(uniqueSymbolsCount, 10),
      iconSrc: "/brand/simbolo-x-azul.png",
      crestSrc: "/brand/simbolo-x-roxo.png",
      unlocked: uniqueSymbolsCount >= 10,
      progressPct: Math.min(100, Math.round((uniqueSymbolsCount / 10) * 100)),
    },
    {
      id: "ascensao-ouro",
      slot: "celebration",
      rank: 1,
      titleKey: "prog.ach_ascensao-ouro_t",
      descriptionKey: "prog.ach_ascensao-ouro_d",
      progressKey: "prog.ach_progress_xp300",
      progressCur: Math.min(xp, 300),
      iconSrc: "/brand/simbolo-estrela-amarela.png",
      crestSrc: "/brand/simbolo-estrela-amarela.png",
      unlocked: xp >= 300,
      progressPct: Math.min(100, Math.round((xp / 300) * 100)),
    },
    {
      id: "mestre-discernimento",
      slot: "celebration",
      rank: 2,
      titleKey: "prog.ach_mestre-discernimento_t",
      descriptionKey: "prog.ach_mestre-discernimento_d",
      progressKey: "prog.ach_progress_xp3000",
      progressCur: Math.min(xp, 3000),
      iconSrc: "/brand/simbolo-x-amarelo.png",
      crestSrc: "/brand/simbolo-x-amarelo.png",
      unlocked: xp >= 3000,
      progressPct: Math.min(100, Math.round((xp / 3000) * 100)),
    },
  ];

  return {
    totalDreams,
    rawXp,
    xp,
    level: currentLevelInfo.level,
    levelTitleKey: currentLevelInfo.titleKey,
    tierIndex,
    subLevel,
    tierProgressPct,
    levelProgressPct: tierProgressPct,
    nextLevelXp,
    xpRemainingToNext,
    goalState,
    prestigeStars,
    currentStreak,
    bestStreak,
    uniqueSymbolsCount,
    reviewedCount,
    cecDistribution,
    topSymbols,
    topFeelings,
    pendingReviewDreams,
    badges,
  };
}
