"use client";

import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import {
  getSoundMutedServerSnapshot,
  getSoundMutedSnapshot,
  playSfx,
  setSoundMuted,
  subscribeSoundMuted,
} from "@/lib/sound-effects";

export function SoundToggle() {
  const { t } = useI18n();
  const muted = useSyncExternalStore(
    subscribeSoundMuted,
    getSoundMutedSnapshot,
    getSoundMutedServerSnapshot
  );

  function handleToggle() {
    const nextMuted = !muted;
    setSoundMuted(nextMuted);
    playSfx(nextMuted ? "toggle_off" : "toggle_on");
  }

  const label = muted ? t("header.soundActivate") : t("header.soundMute");

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label}
      aria-pressed={!muted}
      title={label}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-blue-400 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-sky-300 dark:hover:border-sky-400 sm:h-10 sm:w-10"
    >
      {muted ? (
        <VolumeX className="h-4 w-4 text-slate-400 dark:text-slate-500" />
      ) : (
        <Volume2 className="h-4 w-4" />
      )}
    </button>
  );
}
