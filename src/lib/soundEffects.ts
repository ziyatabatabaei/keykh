export type UiSoundEffect =
  | 'tap'
  | 'switch'
  | 'open'
  | 'close'
  | 'key'
  | 'success'
  | 'error';

const SOUND_STORAGE_KEY = 'kk_ui_sound_enabled';
const DEFAULT_COOLDOWN_MS = 32;

let audioCtx: AudioContext | null = null;
let lastPlayedAt = 0;
let cachedEnabled: boolean | null = null;
const listeners = new Set<(enabled: boolean) => void>();

function readInitialEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (raw === '0' || raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function isSoundEnabled(): boolean {
  if (cachedEnabled === null) {
    cachedEnabled = readInitialEnabled();
  }
  return cachedEnabled;
}

export function setSoundEnabled(enabled: boolean): void {
  cachedEnabled = Boolean(enabled);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, cachedEnabled ? '1' : '0');
    } catch {
      // Ignore storage write errors in private browsing modes
    }
  }
  listeners.forEach((cb) => {
    try {
      cb(cachedEnabled!);
    } catch {
      // Ignore subscriber errors
    }
  });
}

export function toggleSoundEnabled(): boolean {
  const next = !isSoundEnabled();
  setSoundEnabled(next);
  if (next) {
    playUiSound('switch', { force: true });
  }
  return next;
}

export function subscribeSoundPreference(cb: (enabled: boolean) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    try {
      void audioCtx.resume();
    } catch {
      return null;
    }
  }
  return audioCtx;
}

interface ToneSpec {
  type: OscillatorType;
  freqStart: number;
  freqEnd?: number;
  delay?: number;
  duration: number;
  gain: number;
}

function scheduleTone(ctx: AudioContext, now: number, spec: ToneSpec): void {
  const startAt = now + (spec.delay ?? 0);
  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();

  osc.type = spec.type;
  osc.frequency.setValueAtTime(spec.freqStart, startAt);
  if (spec.freqEnd && spec.freqEnd !== spec.freqStart) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, spec.freqEnd),
      startAt + spec.duration,
    );
  }

  gainNode.gain.setValueAtTime(0.0001, startAt);
  gainNode.gain.exponentialRampToValueAtTime(spec.gain, startAt + Math.min(0.012, spec.duration * 0.25));
  gainNode.gain.exponentialRampToValueAtTime(0.0001, startAt + spec.duration);

  osc.connect(gainNode);
  gainNode.connect(ctx.destination);

  osc.start(startAt);
  osc.stop(startAt + spec.duration + 0.02);
}

/**
 * Lightweight zero-asset Web Audio tactile feedback synthesizer.
 * Respects user mute preference, browser autoplay policy, and SSR safety.
 */
export function playUiSound(
  effect: UiSoundEffect,
  options?: { stepIndex?: number; force?: boolean },
): void {
  if (typeof window === 'undefined') return;
  if (!options?.force && !isSoundEnabled()) return;

  const nowMs = Date.now();
  if (!options?.force && nowMs - lastPlayedAt < DEFAULT_COOLDOWN_MS) return;

  // Browser autoplay guard: only synthesize if user activation has occurred or ctx is running
  const userActive =
    typeof navigator === 'undefined' ||
    !('userActivation' in navigator) ||
    Boolean((navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }).userActivation?.hasBeenActive);
  if (!options?.force && !userActive) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  lastPlayedAt = nowMs;
  const now = ctx.currentTime;

  switch (effect) {
    case 'tap':
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 620,
        freqEnd: 460,
        duration: 0.048,
        gain: 0.028,
      });
      break;

    case 'switch':
      scheduleTone(ctx, now, {
        type: 'triangle',
        freqStart: 420,
        freqEnd: 680,
        duration: 0.065,
        gain: 0.032,
      });
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 860,
        freqEnd: 940,
        delay: 0.028,
        duration: 0.055,
        gain: 0.018,
      });
      break;

    case 'open':
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 390,
        freqEnd: 620,
        duration: 0.09,
        gain: 0.026,
      });
      break;

    case 'close':
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 540,
        freqEnd: 340,
        duration: 0.065,
        gain: 0.022,
      });
      break;

    case 'key': {
      const idx = Math.max(0, Math.min(8, options?.stepIndex ?? 0));
      const baseFreq = 520 + idx * 45;
      scheduleTone(ctx, now, {
        type: 'triangle',
        freqStart: baseFreq,
        freqEnd: baseFreq * 1.12,
        duration: 0.045,
        gain: 0.028,
      });
      break;
    }

    case 'success':
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 523.25, // C5
        duration: 0.14,
        gain: 0.035,
      });
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 659.25, // E5
        delay: 0.065,
        duration: 0.16,
        gain: 0.035,
      });
      scheduleTone(ctx, now, {
        type: 'triangle',
        freqStart: 783.99, // G5
        delay: 0.13,
        duration: 0.22,
        gain: 0.024,
      });
      break;

    case 'error':
      scheduleTone(ctx, now, {
        type: 'triangle',
        freqStart: 220,
        freqEnd: 155,
        duration: 0.13,
        gain: 0.04,
      });
      scheduleTone(ctx, now, {
        type: 'triangle',
        freqStart: 175,
        freqEnd: 130,
        delay: 0.075,
        duration: 0.14,
        gain: 0.032,
      });
      break;
  }
}
