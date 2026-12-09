export type ReminderFrequency = "daily" | "every_3_days" | "weekly";

export interface ActiveReminderAlert {
  slotId: string;
  triggeredAt: string;
  isTest?: boolean;
}

export interface ReminderSettings {
  enabled: boolean;
  frequency: ReminderFrequency;
  time: string;
  daysOfWeek: number[];
  onlyWhenPending: boolean;
  browserNotifications: boolean;
  anchorDate: string;
  scheduleUpdatedAt: number;
  lastTriggeredSlot: string | null;
  snoozedUntil: number | null;
  activeReminder: ActiveReminderAlert | null;
}

export const REMINDERS_STORAGE_KEY = "diario-sonhos-reminders-v1";
const REMINDERS_CHANGE_EVENT = "diario-sonhos-reminders-change";

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: false,
  frequency: "daily",
  time: "20:00",
  daysOfWeek: [0],
  onlyWhenPending: false,
  browserNotifications: false,
  anchorDate: "2026-01-01",
  scheduleUpdatedAt: 0,
  lastTriggeredSlot: null,
  snoozedUntil: null,
  activeReminder: null,
};

let cachedRawReminders: string | null = "__init__";
let cachedParsedReminders: ReminderSettings = DEFAULT_REMINDER_SETTINGS;

export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function normalizeTime(raw: unknown): string {
  if (typeof raw !== "string") return "20:00";
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(raw.trim());
  return match ? `${match[1]}:${match[2]}` : "20:00";
}

function normalizeDaysOfWeek(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [0];
  const valid = Array.from(
    new Set(
      raw.filter(
        (d): d is number =>
          typeof d === "number" && Number.isInteger(d) && d >= 0 && d <= 6
      )
    )
  ).sort((a, b) => a - b);
  return valid.length > 0 ? valid : [0];
}

function parseTimeParts(timeStr: string): [number, number] {
  const [hStr, mStr] = normalizeTime(timeStr).split(":");
  return [Number(hStr), Number(mStr)];
}

function parseDateEpochDays(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return 0;
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function subscribeReminderSettings(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(REMINDERS_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(REMINDERS_CHANGE_EVENT, callback);
  };
}

export function getReminderSettingsSnapshot(): ReminderSettings {
  if (typeof window === "undefined") return DEFAULT_REMINDER_SETTINGS;
  try {
    const raw = window.localStorage.getItem(REMINDERS_STORAGE_KEY);
    if (raw === cachedRawReminders) return cachedParsedReminders;
    cachedRawReminders = raw;
    if (!raw) {
      cachedParsedReminders = DEFAULT_REMINDER_SETTINGS;
      return cachedParsedReminders;
    }
    const parsed = JSON.parse(raw) as Partial<ReminderSettings>;
    const freq: ReminderFrequency =
      parsed.frequency === "every_3_days" || parsed.frequency === "weekly"
        ? parsed.frequency
        : "daily";
    cachedParsedReminders = {
      enabled: Boolean(parsed.enabled),
      frequency: freq,
      time: normalizeTime(parsed.time),
      daysOfWeek: normalizeDaysOfWeek(parsed.daysOfWeek),
      onlyWhenPending: Boolean(parsed.onlyWhenPending),
      browserNotifications: Boolean(parsed.browserNotifications),
      anchorDate:
        typeof parsed.anchorDate === "string" && parsed.anchorDate
          ? parsed.anchorDate
          : "2026-01-01",
      scheduleUpdatedAt: Math.max(0, Number(parsed.scheduleUpdatedAt) || 0),
      lastTriggeredSlot:
        typeof parsed.lastTriggeredSlot === "string"
          ? parsed.lastTriggeredSlot
          : null,
      snoozedUntil:
        typeof parsed.snoozedUntil === "number" && parsed.snoozedUntil > 0
          ? parsed.snoozedUntil
          : null,
      activeReminder:
        parsed.activeReminder &&
        typeof parsed.activeReminder.slotId === "string" &&
        typeof parsed.activeReminder.triggeredAt === "string"
          ? {
              slotId: parsed.activeReminder.slotId,
              triggeredAt: parsed.activeReminder.triggeredAt,
              isTest: Boolean(parsed.activeReminder.isTest),
            }
          : null,
    };
    return cachedParsedReminders;
  } catch {
    return DEFAULT_REMINDER_SETTINGS;
  }
}

export function getServerReminderSettingsSnapshot(): ReminderSettings {
  return DEFAULT_REMINDER_SETTINGS;
}

function writeReminderSettings(next: ReminderSettings): void {
  try {
    const serialized = JSON.stringify(next);
    cachedRawReminders = serialized;
    cachedParsedReminders = next;
    window.localStorage.setItem(REMINDERS_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(new Event(REMINDERS_CHANGE_EVENT));
}

export function updateReminderSchedule(
  patch: Partial<
    Pick<
      ReminderSettings,
      | "enabled"
      | "frequency"
      | "time"
      | "daysOfWeek"
      | "onlyWhenPending"
      | "browserNotifications"
    >
  >
): void {
  const current = getReminderSettingsSnapshot();
  const nextTime =
    patch.time !== undefined ? normalizeTime(patch.time) : current.time;
  const nextDays =
    patch.daysOfWeek !== undefined
      ? normalizeDaysOfWeek(patch.daysOfWeek)
      : current.daysOfWeek;
  const nextEnabled =
    patch.enabled !== undefined ? patch.enabled : current.enabled;
  const nextFreq =
    patch.frequency !== undefined ? patch.frequency : current.frequency;

  const scheduleChanged =
    (patch.enabled === true && !current.enabled) ||
    nextFreq !== current.frequency ||
    nextTime !== current.time ||
    nextDays.join(",") !== current.daysOfWeek.join(",");

  const now = new Date();
  writeReminderSettings({
    ...current,
    ...patch,
    enabled: nextEnabled,
    frequency: nextFreq,
    time: nextTime,
    daysOfWeek: nextDays,
    anchorDate: scheduleChanged ? toLocalDateString(now) : current.anchorDate,
    scheduleUpdatedAt: scheduleChanged
      ? now.getTime()
      : current.scheduleUpdatedAt,
    snoozedUntil:
      scheduleChanged || patch.enabled === false ? null : current.snoozedUntil,
    activeReminder: patch.enabled === false ? null : current.activeReminder,
  });
}

export function triggerReminderNow(slotId: string, isTest = false): void {
  const current = getReminderSettingsSnapshot();
  writeReminderSettings({
    ...current,
    lastTriggeredSlot: isTest ? current.lastTriggeredSlot : slotId,
    snoozedUntil: null,
    activeReminder: {
      slotId,
      triggeredAt: new Date().toISOString(),
      isTest,
    },
  });
}

export function markReminderSlotHandled(slotId: string): void {
  const current = getReminderSettingsSnapshot();
  writeReminderSettings({
    ...current,
    lastTriggeredSlot: slotId,
    snoozedUntil: null,
  });
}

export function dismissActiveReminder(): void {
  const current = getReminderSettingsSnapshot();
  writeReminderSettings({
    ...current,
    snoozedUntil: null,
    activeReminder: null,
  });
}

export function snoozeActiveReminder(minutes = 60): void {
  const current = getReminderSettingsSnapshot();
  writeReminderSettings({
    ...current,
    snoozedUntil: Date.now() + minutes * 60_000,
    activeReminder: null,
  });
}

export function doesDateMatchFrequency(
  date: Date,
  settings: ReminderSettings
): boolean {
  if (settings.frequency === "daily") return true;
  if (settings.frequency === "weekly") {
    return settings.daysOfWeek.includes(date.getDay());
  }
  const diffDays =
    parseDateEpochDays(toLocalDateString(date)) -
    parseDateEpochDays(settings.anchorDate);
  const mod = ((diffDays % 3) + 3) % 3;
  return mod === 0;
}

export function findDueReminderSlot(
  settings: ReminderSettings,
  now: Date
): string | null {
  if (!settings.enabled) return null;

  if (settings.snoozedUntil !== null) {
    return now.getTime() >= settings.snoozedUntil
      ? `snooze:${settings.snoozedUntil}`
      : null;
  }

  const [hours, minutes] = parseTimeParts(settings.time);
  const nowTs = now.getTime();

  for (let offset = 0; offset <= 7; offset += 1) {
    const candidate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - offset,
      hours,
      minutes,
      0,
      0
    );
    if (!doesDateMatchFrequency(candidate, settings)) continue;
    const slotTs = candidate.getTime();
    if (slotTs > nowTs) continue;
    if (slotTs < settings.scheduleUpdatedAt) return null;

    const slotId = `${toLocalDateString(candidate)}T${normalizeTime(settings.time)}`;
    if (
      settings.lastTriggeredSlot === slotId ||
      settings.activeReminder?.slotId === slotId
    ) {
      return null;
    }
    return slotId;
  }

  return null;
}

export function getNextReminderDate(
  settings: ReminderSettings,
  now: Date
): Date | null {
  if (!settings.enabled) return null;

  if (settings.snoozedUntil !== null && settings.snoozedUntil > now.getTime()) {
    return new Date(settings.snoozedUntil);
  }

  const [hours, minutes] = parseTimeParts(settings.time);
  const nowTs = now.getTime();

  for (let offset = 0; offset <= 14; offset += 1) {
    const candidate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
      hours,
      minutes,
      0,
      0
    );
    if (!doesDateMatchFrequency(candidate, settings)) continue;
    if (candidate.getTime() > nowTs) {
      return candidate;
    }
  }

  return null;
}

export function getBrowserNotificationPermission():
  | NotificationPermission
  | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return window.Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | "unsupported"
> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  try {
    return await window.Notification.requestPermission();
  } catch {
    return window.Notification.permission;
  }
}

export async function dispatchBrowserNotification(
  title: string,
  body: string
): Promise<void> {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (window.Notification.permission !== "granted") return;

  const options: NotificationOptions = {
    body,
    icon: "/app-icon-192.png",
    badge: "/app-icon-192.png",
    tag: "diario-sonhos-review-reminder",
    data: { url: "/?action=review" },
  };

  if ("serviceWorker" in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && "showNotification" in reg) {
        await reg.showNotification(title, options);
        return;
      }
    } catch {
      // Fallback to Notification constructor below
    }
  }

  try {
    const notif = new window.Notification(title, options);
    notif.onclick = () => {
      window.focus();
      window.dispatchEvent(new Event("diario-open-dream-review"));
      notif.close();
    };
  } catch {
    // Ignore environments that block direct Notification constructor
  }
}
