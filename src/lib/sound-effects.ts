"use client";

export type SfxType =
  | "xp"
  | "moeda"
  | "level_up"
  | "conquista"
  | "missao"
  | "streak"
  | "clique"
  | "toggle_on"
  | "toggle_off"
  | "tab"
  | "chip"
  | "tagAdd"
  | "copy"
  | "save"
  | "achievement"
  | "delete"
  | "error"
  | "unmute";

const SFX_STORAGE_KEY = "diario-sonhos-sfx-enabled";
const SFX_CHANGE_EVENT = "diario-sonhos-sfx-change";
const listeners = new Set<() => void>();

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!sharedAudioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => undefined);
  }
  return sharedAudioCtx;
}

export function subscribeSoundMuted(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    const onStorage = (e: StorageEvent) => {
      if (e.key === SFX_STORAGE_KEY) listener();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(SFX_CHANGE_EVENT, listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(SFX_CHANGE_EVENT, listener);
    };
  }
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Padrão obrigatório (opt-in): inicia desligado (false) até o usuário ativar no toggle.
 */
export function isSoundEnabledSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SFX_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function getSoundMutedSnapshot(): boolean {
  return !isSoundEnabledSnapshot();
}

export function getSoundMutedServerSnapshot(): boolean {
  // Determinístico no SSR: sempre desligado (muted = true) por padrão
  return true;
}

export function setSoundMuted(muted: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SFX_STORAGE_KEY, muted ? "0" : "1");
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(new Event(SFX_CHANGE_EVENT));
  listeners.forEach((fn) => fn());
}

type SuaveKitFile =
  | "xp"
  | "moeda"
  | "level_up"
  | "conquista"
  | "missao"
  | "streak"
  | "clique"
  | "toggle_on"
  | "toggle_off";

const SFX_FILE_MAP: Record<Exclude<SfxType, "error">, SuaveKitFile> = {
  xp: "xp",
  tagAdd: "xp",
  moeda: "moeda",
  copy: "moeda",
  level_up: "level_up",
  conquista: "conquista",
  achievement: "conquista",
  missao: "missao",
  save: "missao",
  streak: "streak",
  clique: "clique",
  tab: "clique",
  chip: "clique",
  delete: "clique",
  toggle_on: "toggle_on",
  unmute: "toggle_on",
  toggle_off: "toggle_off",
};

function playSoftFallbackTone(file: SuaveKitFile): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";

    const freqMap: Record<SuaveKitFile, number> = {
      clique: 540,
      toggle_on: 660,
      toggle_off: 420,
      xp: 740,
      moeda: 880,
      missao: 659.25,
      streak: 783.99,
      conquista: 987.77,
      level_up: 1046.5,
    };

    const freq = freqMap[file];
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  } catch {
    // Ignore audio fallback errors
  }
}

function playKitFile(file: SuaveKitFile): void {
  if (typeof window === "undefined") return;
  try {
    const audio = new Audio(`/sfx/suave/${file}.ogg`);
    audio.volume = 0.45;
    audio.play().catch(() => {
      try {
        const wavFallback = new Audio(`/sfx/suave/${file}.wav`);
        wavFallback.volume = 0.45;
        wavFallback.play().catch(() => playSoftFallbackTone(file));
      } catch {
        playSoftFallbackTone(file);
      }
    });
  } catch {
    playSoftFallbackTone(file);
  }
}

// Escala pentatônica suave em Dó Maior (0 a 5 da Escala CEC)
const CEC_PENTATONIC_HZ = [
  440.0, // 0 - A4
  523.25, // 1 - C5
  587.33, // 2 - D5
  659.25, // 3 - E5
  783.99, // 4 - G5
  1046.5, // 5 - C6
];

export function playScaleStep(step: number): void {
  if (getSoundMutedSnapshot()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const clamped = Math.max(0, Math.min(5, Math.round(step)));
    const baseFreq = CEC_PENTATONIC_HZ[clamped] ?? 523.25;
    const start = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(baseFreq, start);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.linearRampToValueAtTime(0.065, start + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.15);
  } catch {
    // Ignore audio errors
  }
}

export function playSfx(type: SfxType): void {
  // Falha segura: nunca há punição sonora em erros
  if (type === "error") return;

  // toggle_on / unmute tocam apenas ao ativar; toggle_off pode tocar no clique de silenciar
  const isToggleFeedback = type === "toggle_on" || type === "unmute" || type === "toggle_off";
  if (!isToggleFeedback && getSoundMutedSnapshot()) return;

  const file = SFX_FILE_MAP[type];
  if (!file) return;
  playKitFile(file);
}
