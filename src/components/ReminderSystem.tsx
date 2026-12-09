"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  Bell,
  BellOff,
  BellRing,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Sparkles,
  X,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import {
  dismissActiveReminder,
  dispatchBrowserNotification,
  findDueReminderSlot,
  getBrowserNotificationPermission,
  getNextReminderDate,
  getReminderSettingsSnapshot,
  getServerReminderSettingsSnapshot,
  markReminderSlotHandled,
  requestBrowserNotificationPermission,
  snoozeActiveReminder,
  subscribeReminderSettings,
  triggerReminderNow,
  updateReminderSchedule,
  type ReminderFrequency,
} from "@/lib/reminders";
import { playSfx } from "@/lib/sound-effects";
import type { DreamEntry } from "@/lib/types";
import { CardCrestWatermark } from "./VisualProgressionLayer";

interface ReminderNotificationBannerProps {
  totalDreams: number;
  pendingDreams: DreamEntry[];
  onReviewDreams: () => void;
  onOpenRadar: () => void;
}

const TIME_PRESETS = [
  { time: "08:00", labelKey: "rem.presetMorning" },
  { time: "13:00", labelKey: "rem.presetAfternoon" },
  { time: "20:00", labelKey: "rem.presetEvening" },
] as const;

const FREQUENCIES: {
  id: ReminderFrequency;
  titleKey: string;
  subKey: string;
}[] = [
  { id: "daily", titleKey: "rem.freq_daily", subKey: "rem.freq_daily_sub" },
  {
    id: "every_3_days",
    titleKey: "rem.freq_every_3_days",
    subKey: "rem.freq_every_3_days_sub",
  },
  { id: "weekly", titleKey: "rem.freq_weekly", subKey: "rem.freq_weekly_sub" },
];

export function ReminderNotificationBanner({
  totalDreams,
  pendingDreams,
  onReviewDreams,
  onOpenRadar,
}: ReminderNotificationBannerProps) {
  const { t, formatNumber } = useI18n();
  const settings = useSyncExternalStore(
    subscribeReminderSettings,
    getReminderSettingsSnapshot,
    getServerReminderSettingsSnapshot
  );

  const pendingCount = pendingDreams.length;
  const firstPendingTitle = pendingDreams[0]?.title || "";

  const buildAlertCopy = useCallback(() => {
    if (pendingCount > 0) {
      return {
        title: t("rem.alertTitlePending", {
          count: formatNumber(pendingCount),
        }),
        body: t("rem.alertBodyPending", { title: firstPendingTitle }),
        cta: t("rem.alertCtaPending", { count: formatNumber(pendingCount) }),
      };
    }
    if (totalDreams > 0) {
      return {
        title: t("rem.alertTitleRegular"),
        body: t("rem.alertBodyRegular", { count: formatNumber(totalDreams) }),
        cta: t("rem.alertCtaRegular"),
      };
    }
    return {
      title: t("rem.alertTitleEmpty"),
      body: t("rem.alertBodyEmpty"),
      cta: t("rem.alertCtaEmpty"),
    };
  }, [firstPendingTitle, formatNumber, pendingCount, t, totalDreams]);

  // Scheduler effect: checks due reminder slots and schedules exact next check
  useEffect(() => {
    if (typeof window === "undefined") return;

    function evaluateSchedule() {
      const current = getReminderSettingsSnapshot();
      const now = new Date();
      const dueSlot = findDueReminderSlot(current, now);
      if (dueSlot) {
        if (current.onlyWhenPending && pendingCount === 0) {
          markReminderSlotHandled(dueSlot);
        } else {
          triggerReminderNow(dueSlot, false);
          playSfx("missao");
          if (current.browserNotifications) {
            const copy = buildAlertCopy();
            void dispatchBrowserNotification(copy.title, copy.body);
          }
        }
      }
    }

    evaluateSchedule();

    if (!settings.enabled) return;

    const nextDate = getNextReminderDate(settings, new Date());
    const msUntilNext = nextDate
      ? Math.max(1000, Math.min(30_000, nextDate.getTime() - Date.now() + 250))
      : 30_000;

    const timer = window.setTimeout(evaluateSchedule, msUntilNext);

    function handleVisibilityOrFocus() {
      if (document.visibilityState === "visible") {
        evaluateSchedule();
      }
    }

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [buildAlertCopy, pendingCount, settings]);

  // Handle OS notification click / SW postMessage / ?action=review deep-link
  useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    if (params.get("action") === "review") {
      window.history.replaceState({}, "", window.location.pathname);
      dismissActiveReminder();
      onReviewDreams();
    }

    function handleOpenReviewEvent() {
      dismissActiveReminder();
      onReviewDreams();
    }

    function handleSwMessage(event: MessageEvent) {
      if (event.data && event.data.type === "OPEN_DREAM_REVIEW") {
        dismissActiveReminder();
        onReviewDreams();
      }
    }

    window.addEventListener("diario-open-dream-review", handleOpenReviewEvent);
    navigator.serviceWorker?.addEventListener("message", handleSwMessage);

    return () => {
      window.removeEventListener(
        "diario-open-dream-review",
        handleOpenReviewEvent
      );
      navigator.serviceWorker?.removeEventListener("message", handleSwMessage);
    };
  }, [onReviewDreams]);

  if (!settings.activeReminder) return null;

  const copy = buildAlertCopy();

  return (
    <section
      role="region"
      aria-live="polite"
      aria-label={t("rem.alertKicker")}
      className="camis-surface-card camis-surface-card--tinted relative overflow-hidden rounded-3xl border border-blue-200 bg-gradient-to-br from-blue-50 via-white to-sky-50 p-4 shadow-md dark:border-sky-500/35 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950/50 sm:p-5"
    >
      <CardCrestWatermark />
      <div className="relative z-10 flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm dark:bg-sky-400 dark:text-slate-950">
            <BellRing className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-sky-300">
                {t("rem.alertKicker")}
              </span>
              {settings.activeReminder.isTest && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                  {t("rem.alertTestBadge")}
                </span>
              )}
            </div>
            <h2 className="tier-foil-title text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
              {copy.title}
            </h2>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {copy.body}
            </p>
          </div>
        </div>

        <button
          type="button"
          aria-label={t("rem.alertDismissAria")}
          onClick={() => {
            playSfx("clique");
            dismissActiveReminder();
          }}
          className="absolute right-0 top-0 inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="relative z-10 mt-3.5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:pl-[52px]">
        <button
          type="button"
          onClick={() => {
            playSfx("clique");
            dismissActiveReminder();
            onReviewDreams();
          }}
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
        >
          <span>{copy.cta}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => {
            playSfx("tab");
            dismissActiveReminder();
            onOpenRadar();
          }}
          className="inline-flex min-h-[38px] items-center justify-center rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          {t("rem.alertCtaRadar")}
        </button>

        <button
          type="button"
          onClick={() => {
            playSfx("chip");
            snoozeActiveReminder(60);
          }}
          className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-white/80 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t("rem.alertSnoozeBtn")}</span>
        </button>
      </div>
    </section>
  );
}

interface ReminderSettingsCardProps {
  collapsible?: boolean;
}

export function ReminderSettingsCard({
  collapsible = false,
}: ReminderSettingsCardProps) {
  const { locale, t } = useI18n();
  const settings = useSyncExternalStore(
    subscribeReminderSettings,
    getReminderSettingsSnapshot,
    getServerReminderSettingsSnapshot
  );
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const [configOpen, setConfigOpen] = useState(!collapsible);
  const [permOverride, setPermOverride] = useState<
    NotificationPermission | "unsupported" | null
  >(null);
  const [testSent, setTestSent] = useState(false);

  const browserPerm = mounted
    ? (permOverride ?? getBrowserNotificationPermission())
    : "default";

  const nextReminderDate = mounted
    ? getNextReminderDate(settings, new Date())
    : null;
  const formattedNext = nextReminderDate
    ? new Intl.DateTimeFormat(locale, {
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }).format(nextReminderDate)
    : null;

  function handleToggleEnabled() {
    const next = !settings.enabled;
    playSfx(next ? "toggle_on" : "toggle_off");
    updateReminderSchedule({ enabled: next });
    if (next && collapsible) {
      setConfigOpen(true);
    }
  }

  function handleToggleDay(day: number) {
    playSfx("chip");
    const exists = settings.daysOfWeek.includes(day);
    if (exists && settings.daysOfWeek.length === 1) {
      return;
    }
    const nextDays = exists
      ? settings.daysOfWeek.filter((d) => d !== day)
      : [...settings.daysOfWeek, day];
    updateReminderSchedule({ daysOfWeek: nextDays });
  }

  async function handleEnableBrowserNotifications() {
    playSfx("clique");
    const result = await requestBrowserNotificationPermission();
    setPermOverride(result);
    if (result === "granted") {
      updateReminderSchedule({ browserNotifications: true });
    }
  }

  function handleTestReminder() {
    playSfx("missao");
    triggerReminderNow(`test-${Date.now()}`, true);
    if (settings.browserNotifications && browserPerm === "granted") {
      void dispatchBrowserNotification(
        t("rem.alertTitleRegular"),
        t("rem.alertBodyRegular", { count: "★" })
      );
    }
    setTestSent(true);
    setTimeout(() => setTestSent(false), 3500);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <section className="camis-surface-card rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <CardCrestWatermark />
      <div className="relative z-10 space-y-4">
        {/* Cabeçalho com status + switch */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${
                settings.enabled
                  ? "bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-sky-300"
                  : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
              }`}
            >
              {settings.enabled ? (
                <BellRing className="h-4 w-4" aria-hidden="true" />
              ) : (
                <BellOff className="h-4 w-4" aria-hidden="true" />
              )}
            </span>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="tier-foil-title text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                  {t("rem.cardTitle")}
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    settings.enabled
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {settings.enabled ? t("rem.statusOn") : t("rem.statusOff")}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {settings.enabled && formattedNext
                  ? t("rem.nextLabel", { when: formattedNext })
                  : t("rem.summaryDisabled")}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={settings.enabled}
              aria-label={t("rem.toggleAria")}
              onClick={handleToggleEnabled}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                settings.enabled
                  ? "bg-blue-600 text-white shadow-sm hover:bg-blue-700 dark:bg-sky-400 dark:text-slate-950"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              }`}
            >
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {settings.enabled
                  ? t("rem.toggleDisable")
                  : t("rem.toggleEnable")}
              </span>
            </button>

            {collapsible && (
              <button
                type="button"
                aria-expanded={configOpen}
                onClick={() => {
                  playSfx("tab");
                  setConfigOpen((prev) => !prev);
                }}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <span>
                  {configOpen ? t("rem.closeConfigBtn") : t("rem.configureBtn")}
                </span>
                {configOpen ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Painel de configuração */}
        {configOpen && (
          <div className="space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {t("rem.cardSub")}
            </p>

            {/* Frequência */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t("rem.freqLabel")}
              </span>
              <div className="grid gap-2 sm:grid-cols-3">
                {FREQUENCIES.map((freq) => {
                  const active = settings.frequency === freq.id;
                  return (
                    <button
                      key={freq.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        playSfx("chip");
                        updateReminderSchedule({
                          frequency: freq.id,
                          enabled: true,
                        });
                      }}
                      className={`camis-subcard rounded-2xl border p-3 text-left transition ${
                        active
                          ? "border-blue-500 bg-blue-50/80 ring-1 ring-blue-500/30 dark:border-sky-400 dark:bg-blue-950/50"
                          : "border-slate-200 bg-slate-50/70 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60"
                      }`}
                    >
                      <span className="block text-xs font-bold text-slate-900 dark:text-white">
                        {t(freq.titleKey)}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-slate-500 dark:text-slate-400">
                        {t(freq.subKey)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dias da semana (se frequency === weekly) */}
            {settings.frequency === "weekly" && (
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t("rem.daysLabel")}
                </span>
                <div className="grid grid-cols-7 gap-1 sm:gap-2">
                  {[0, 1, 2, 3, 4, 5, 6].map((day) => {
                    const selected = settings.daysOfWeek.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => handleToggleDay(day)}
                        className={`min-h-[38px] rounded-full px-1 py-1.5 text-[11px] font-bold transition ${
                          selected
                            ? "bg-blue-600 text-white shadow-sm dark:bg-sky-400 dark:text-slate-950"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {t(`rem.day_${day}`)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Horário + presets */}
            <div className="space-y-2">
              <label
                htmlFor="reminder-time-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {t("rem.timeLabel")}
              </label>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  id="reminder-time-input"
                  type="time"
                  value={settings.time}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    updateReminderSchedule({
                      time: e.target.value,
                      enabled: true,
                    });
                  }}
                  className="min-h-[40px] w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-blue-500 sm:w-36 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <div className="flex flex-wrap gap-1.5">
                  {TIME_PRESETS.map((preset) => {
                    const active = settings.time === preset.time;
                    return (
                      <button
                        key={preset.time}
                        type="button"
                        onClick={() => {
                          playSfx("chip");
                          updateReminderSchedule({
                            time: preset.time,
                            enabled: true,
                          });
                        }}
                        className={`min-h-[36px] rounded-full px-3 py-1 text-xs font-semibold transition ${
                          active
                            ? "bg-slate-900 text-white dark:bg-sky-400 dark:text-slate-950"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {t(preset.labelKey)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Opção: apenas quando houver pendências 3-7d */}
            <button
              type="button"
              role="switch"
              aria-checked={settings.onlyWhenPending}
              onClick={() => {
                playSfx("chip");
                updateReminderSchedule({
                  onlyWhenPending: !settings.onlyWhenPending,
                });
              }}
              className="camis-subcard flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 text-left text-xs transition hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-950/60"
            >
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {t("rem.onlyPendingLabel")}
              </span>
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                  settings.onlyWhenPending
                    ? "border-blue-600 bg-blue-600 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-slate-950"
                    : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900"
                }`}
              >
                {settings.onlyWhenPending && (
                  <Check className="h-3 w-3" aria-hidden="true" />
                )}
              </span>
            </button>

            {/* Notificações do navegador + Testar lembrete */}
            <div className="camis-subcard space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950/60">
              <p className="font-bold text-slate-800 dark:text-slate-100">
                {t("rem.browserTitle")}
              </p>
              <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                {browserPerm === "unsupported"
                  ? t("rem.browserUnsupported")
                  : browserPerm === "denied"
                    ? t("rem.browserDenied")
                    : browserPerm === "granted"
                      ? t("rem.browserGranted")
                      : t("rem.browserDefault")}
              </p>

              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                {browserPerm === "default" && (
                  <button
                    type="button"
                    onClick={() => void handleEnableBrowserNotifications()}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t("rem.browserEnableBtn")}</span>
                  </button>
                )}

                {browserPerm === "granted" && (
                  <button
                    type="button"
                    aria-pressed={settings.browserNotifications}
                    onClick={() => {
                      playSfx(
                        settings.browserNotifications
                          ? "toggle_off"
                          : "toggle_on"
                      );
                      updateReminderSchedule({
                        browserNotifications: !settings.browserNotifications,
                      });
                    }}
                    className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                      settings.browserNotifications
                        ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-500/30"
                        : "border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    }`}
                  >
                    <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {settings.browserNotifications
                        ? t("rem.browserToggleOn")
                        : t("rem.browserToggleOff")}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleTestReminder}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("rem.testBtn")}</span>
                </button>
              </div>

              {testSent && (
                <p
                  role="status"
                  className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
                >
                  {t("rem.testSentNote")}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
