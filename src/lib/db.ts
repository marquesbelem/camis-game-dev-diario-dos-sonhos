import Dexie, { type EntityTable } from "dexie";
import type { ConfirmationScore, DreamEntry } from "./types";
import { calculateCecTotal } from "./cec-scale";

const GROUPS_STORAGE_KEY = "diario-sonhos-groups-v1";
const GROUPS_CHANGE_EVENT = "diario-sonhos-groups-change";
const EMPTY_GROUPS: string[] = [];
let cachedRawGroups: string | null = "__init__";
let cachedParsedGroups: string[] = EMPTY_GROUPS;

export function subscribeSavedGroups(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(GROUPS_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(GROUPS_CHANGE_EVENT, callback);
  };
}

export function getSavedGroupNames(): string[] {
  if (typeof window === "undefined") return EMPTY_GROUPS;
  try {
    const raw = window.localStorage.getItem(GROUPS_STORAGE_KEY);
    if (raw === cachedRawGroups) return cachedParsedGroups;
    cachedRawGroups = raw;
    if (!raw) {
      cachedParsedGroups = EMPTY_GROUPS;
      return cachedParsedGroups;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedParsedGroups = Array.isArray(parsed)
      ? parsed.filter(
          (item): item is string =>
            typeof item === "string" && item.trim().length > 0
        )
      : EMPTY_GROUPS;
    return cachedParsedGroups;
  } catch {
    return EMPTY_GROUPS;
  }
}

export function getServerSavedGroupNames(): string[] {
  return EMPTY_GROUPS;
}

function writeSavedGroupNames(groups: string[]) {
  const unique = Array.from(
    new Set(groups.map((g) => g.trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));
  try {
    const serialized = JSON.stringify(unique);
    cachedRawGroups = serialized;
    cachedParsedGroups = unique;
    window.localStorage.setItem(GROUPS_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(new Event(GROUPS_CHANGE_EVENT));
}

export function registerSavedGroupName(name: string): void {
  const clean = name.trim();
  if (!clean || typeof window === "undefined") return;
  const current = getSavedGroupNames();
  if (current.includes(clean)) return;
  writeSavedGroupNames([...current, clean]);
}

export function removeSavedGroupName(name: string): void {
  const clean = name.trim();
  if (!clean || typeof window === "undefined") return;
  const current = getSavedGroupNames();
  if (!current.includes(clean)) return;
  writeSavedGroupNames(current.filter((item) => item !== clean));
}

class DiarioDosSonhosDatabase extends Dexie {
  dreams!: EntityTable<DreamEntry, "id">;

  constructor() {
    super("DiarioDosSonhosDB");
    this.version(1).stores({
      dreams: "++id, dreamDate, cecTotal, *symbols, createdAt, reviewedAt",
    });
    this.version(2).stores({
      dreams:
        "++id, dreamDate, cecTotal, *symbols, groupName, createdAt, reviewedAt",
    });
  }
}

export const db = new DiarioDosSonhosDatabase();

export async function createDreamEntry(
  input: Omit<DreamEntry, "id" | "createdAt" | "updatedAt" | "cecTotal">
): Promise<number> {
  const now = new Date().toISOString();
  const cecTotal = calculateCecTotal(
    input.clarity,
    input.emotion,
    input.confirmation
  );
  const id = await db.dreams.add({
    ...input,
    cecTotal,
    createdAt: now,
    updatedAt: now,
  });
  return Number(id);
}

export async function updateDreamEntry(
  id: number,
  updates: Partial<Omit<DreamEntry, "id" | "createdAt">>
): Promise<void> {
  const existing = await db.dreams.get(id);
  if (!existing) return;

  const clarity = updates.clarity ?? existing.clarity;
  const emotion = updates.emotion ?? existing.emotion;
  const confirmation = updates.confirmation ?? existing.confirmation;

  await db.dreams.update(id, {
    ...updates,
    cecTotal: calculateCecTotal(clarity, emotion, confirmation),
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteDreamEntry(id: number): Promise<void> {
  await db.dreams.delete(id);
}

export async function setDreamGroup(
  id: number,
  groupName: string
): Promise<void> {
  const clean = groupName.trim();
  if (clean) {
    registerSavedGroupName(clean);
  }
  await db.dreams.update(id, {
    groupName: clean,
    updatedAt: new Date().toISOString(),
  });
}

export async function syncGroupMembership(
  groupName: string,
  memberIds: number[],
  previousGroupName?: string
): Promise<void> {
  const clean = groupName.trim();
  if (!clean) return;

  registerSavedGroupName(clean);
  if (previousGroupName && previousGroupName.trim() !== clean) {
    removeSavedGroupName(previousGroupName);
  }

  const memberSet = new Set(memberIds);
  const now = new Date().toISOString();

  await db.transaction("rw", db.dreams, async () => {
    const all = await db.dreams.toArray();
    for (const dream of all) {
      if (dream.id === undefined) continue;
      const currentGroup = (dream.groupName ?? "").trim();
      const shouldBelong = memberSet.has(dream.id);
      if (shouldBelong && currentGroup !== clean) {
        await db.dreams.update(dream.id, { groupName: clean, updatedAt: now });
      } else if (
        !shouldBelong &&
        (currentGroup === clean ||
          (Boolean(previousGroupName) &&
            currentGroup === previousGroupName?.trim()))
      ) {
        await db.dreams.update(dream.id, { groupName: "", updatedAt: now });
      }
    }
  });
}

export async function applyGroupBatchReview(
  dreamIds: number[],
  reviewNote: string,
  confirmationOverride?: ConfirmationScore | null
): Promise<void> {
  const cleanNote = reviewNote.trim();
  const hasConfOverride = typeof confirmationOverride === "number";
  if (!cleanNote && !hasConfOverride) return;

  const now = new Date().toISOString();

  await db.transaction("rw", db.dreams, async () => {
    for (const id of dreamIds) {
      const existing = await db.dreams.get(id);
      if (!existing) continue;

      const nextConfirmation = hasConfOverride
        ? confirmationOverride
        : existing.confirmation;
      const existingReview = (existing.sevenDayReview ?? "").trim();
      const nextReview = cleanNote
        ? existingReview && !existingReview.includes(cleanNote)
          ? `${existingReview}\n\n${cleanNote}`
          : existingReview || cleanNote
        : existing.sevenDayReview;

      await db.dreams.update(id, {
        sevenDayReview: nextReview,
        confirmation: nextConfirmation,
        cecTotal: calculateCecTotal(
          existing.clarity,
          existing.emotion,
          nextConfirmation
        ),
        reviewedAt: existing.reviewedAt || now,
        updatedAt: now,
      });
    }
  });
}

export async function exportAllDreamsJson(): Promise<string> {
  const dreams = await db.dreams.orderBy("dreamDate").reverse().toArray();
  return JSON.stringify(
    {
      app: "diario-dos-sonhos-escala-cec",
      exportedAt: new Date().toISOString(),
      version: 1,
      entries: dreams,
    },
    null,
    2
  );
}

export async function importDreamsFromJson(rawJson: string): Promise<number> {
  const parsed = JSON.parse(rawJson) as { entries?: DreamEntry[] } | DreamEntry[];
  const list = Array.isArray(parsed) ? parsed : parsed.entries;
  if (!Array.isArray(list)) {
    throw new Error("Formato de backup inválido.");
  }

  const sanitized: Omit<DreamEntry, "id">[] = list
    .filter((item) => item && typeof item.narrative === "string" && typeof item.dreamDate === "string")
    .map((item) => {
      const clarity = ([1, 2, 3, 4, 5].includes(item.clarity) ? item.clarity : 3) as DreamEntry["clarity"];
      const emotion = ([1, 2, 3, 4, 5].includes(item.emotion) ? item.emotion : 3) as DreamEntry["emotion"];
      const confirmation = ([0, 1, 2, 3, 4, 5].includes(item.confirmation)
        ? item.confirmation
        : 0) as DreamEntry["confirmation"];
      const now = new Date().toISOString();

      return {
        createdAt: item.createdAt || now,
        updatedAt: item.updatedAt || now,
        dreamDate: item.dreamDate,
        approxTime: item.approxTime || "",
        sleepLocation: item.sleepLocation || "",
        preSleepStates: Array.isArray(item.preSleepStates) ? item.preSleepStates : [],
        preSleepCustom: item.preSleepCustom || "",
        title: item.title || "Registro importado",
        narrative: item.narrative,
        symbols: Array.isArray(item.symbols) ? item.symbols : [],
        groupName: typeof item.groupName === "string" ? item.groupName.trim() : "",
        virtueConnection: item.virtueConnection || "",
        ethicalAction: item.ethicalAction || "",
        notableMarkers: Array.isArray(item.notableMarkers) ? item.notableMarkers : [],
        notableCustom: item.notableCustom || "",
        wakeFeelings: Array.isArray(item.wakeFeelings) ? item.wakeFeelings : [],
        wakeCustom: item.wakeCustom || "",
        emotionalValence:
          item.emotionalValence === "positiva" ||
          item.emotionalValence === "desafiadora"
            ? item.emotionalValence
            : "neutra",
        clarity,
        emotion,
        confirmation,
        cecTotal: calculateCecTotal(clarity, emotion, confirmation),
        dayReverberation: item.dayReverberation || "",
        personalInterpretation: item.personalInterpretation || "",
        sevenDayReview: item.sevenDayReview || "",
        reviewedAt: item.reviewedAt || undefined,
      };
    });

  if (sanitized.length === 0) {
    throw new Error("Nenhum registro válido encontrado no arquivo.");
  }

  await db.dreams.bulkAdd(sanitized);
  return sanitized.length;
}
