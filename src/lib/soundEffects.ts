export type UiSoundEffect =
  | 'tap'
  | 'switch'
  | 'open'
  | 'close'
  | 'drawer-open'
  | 'drawer-close'
  | 'accordion'
  | 'key'
  | 'lock-in'
  | 'scribble-tick'
  | 'pentatonic'
  | 'lamp'
  | 'footstep'
  | 'progress'
  | 'tick-roll'
  | 'success'
  | 'error';

export interface PlayUiSoundOptions {
  stepIndex?: number;
  /** Stereo pan from -1 (left) to +1 (right) */
  pan?: number;
  /** Normalized progress 0..1 used by 'progress' sound pitch scaling */
  progressRatio?: number;
  force?: boolean;
}

const DEFAULT_COOLDOWN_MS = 34;
const MAX_ACTIVE_VOICES = 5;

let audioCtx: AudioContext | null = null;
let lastPlayedAt = 0;
let lastEffectPlayedAt: Partial<Record<UiSoundEffect, number>> = {};
let activeVoiceCount = 0;
let autoUnlockInstalled = false;
const listeners = new Set<(enabled: boolean) => void>();

/**
 * Sound effects are always enabled platform-wide per user preference.
 */
export function isSoundEnabled(): boolean {
  return true;
}

export function setSoundEnabled(_enabled: boolean): void {
  listeners.forEach((cb) => {
    try {
      cb(true);
    } catch {
      // Ignore subscriber errors
    }
  });
}

export function toggleSoundEnabled(): boolean {
  playUiSound('switch', { force: true });
  return true;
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

/**
 * Installs a lightweight one-time listener that resumes Web Audio on the user's
 * very first pointer, touch, or keyboard interaction so subsequent animations play seamlessly.
 */
export function installAudioAutoUnlock(): () => void {
  if (typeof window === 'undefined' || autoUnlockInstalled) {
    return () => {};
  }
  autoUnlockInstalled = true;

  const unlock = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'running') {
      cleanup();
    }
  };

  const cleanup = () => {
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
    window.removeEventListener('touchstart', unlock);
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });

  return cleanup;
}

interface ToneSpec {
  type: OscillatorType;
  freqStart: number;
  freqEnd?: number;
  delay?: number;
  duration: number;
  gain: number;
  pan?: number;
}

function scheduleTone(ctx: AudioContext, now: number, spec: ToneSpec): void {
  if (activeVoiceCount >= MAX_ACTIVE_VOICES) return;

  const startAt = now + (spec.delay ?? 0);
  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();

  osc.type = spec.type;
  osc.frequency.setValueAtTime(Math.max(40, spec.freqStart), startAt);
  if (spec.freqEnd && spec.freqEnd !== spec.freqStart) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, spec.freqEnd),
      startAt + spec.duration,
    );
  }

  gainNode.gain.setValueAtTime(0.0001, startAt);
  gainNode.gain.exponentialRampToValueAtTime(
    Math.max(0.0002, spec.gain),
    startAt + Math.min(0.012, spec.duration * 0.28),
  );
  gainNode.gain.exponentialRampToValueAtTime(0.0001, startAt + spec.duration);

  const clampedPan =
    typeof spec.pan === 'number' && Number.isFinite(spec.pan)
      ? Math.max(-0.85, Math.min(0.85, spec.pan))
      : 0;

  if (clampedPan !== 0 && typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(clampedPan, startAt);
    osc.connect(gainNode);
    gainNode.connect(panner);
    panner.connect(ctx.destination);
  } else {
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
  }

  activeVoiceCount += 1;
  osc.onended = () => {
    activeVoiceCount = Math.max(0, activeVoiceCount - 1);
  };

  osc.start(startAt);
  osc.stop(startAt + spec.duration + 0.02);
}

const PENTATONIC_SCALE = [523.25, 587.33, 659.25, 783.99, 1046.5];

const PER_EFFECT_COOLDOWN: Partial<Record<UiSoundEffect, number>> = {
  footstep: 170,
  'tick-roll': 28,
  progress: 90,
  lamp: 80,
  pentatonic: 90,
};

/**
 * Zero-asset Web Audio tactile & spatial sound director.
 * Always active, stereo-pan aware, voice-limited, and SSR-safe.
 */
export function playUiSound(
  effect: UiSoundEffect,
  options?: PlayUiSoundOptions,
): void {
  if (typeof window === 'undefined') return;

  const nowMs = Date.now();
  const minCooldown = PER_EFFECT_COOLDOWN[effect] ?? DEFAULT_COOLDOWN_MS;
  const lastSameAt = lastEffectPlayedAt[effect] ?? 0;

  if (!options?.force) {
    if (nowMs - lastSameAt < minCooldown) return;
    if (effect !== 'success' && effect !== 'lock-in' && nowMs - lastPlayedAt < 18) return;
  }

  // Browser autoplay guard: synthesize only once user activation has unlocked Web Audio
  const userActive =
    typeof navigator === 'undefined' ||
    !('userActivation' in navigator) ||
    Boolean(
      (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } })
        .userActivation?.hasBeenActive,
    );
  if (!options?.force && !userActive) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  lastPlayedAt = nowMs;
  lastEffectPlayedAt[effect] = nowMs;
  const now = ctx.currentTime;
  const pan = options?.pan ?? 0;

  switch (effect) {
    case 'tap':
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 620,
        freqEnd: 460,
        duration: 0.048,
        gain: 0.026,
        pan,
      });
      break;

    case 'switch':
      scheduleTone(ctx, now, {
        type: 'triangle',
        freqStart: 440,
        freqEnd: 690,
        duration: 0.062,
        gain: 0.028,
        pan,
      });
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 880,
        freqEnd: 960,
        delay: 0.026,
        duration: 0.052,
        gain: 0.016,
        pan,
      });
      break;

    case 'open':
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 360,
        freqEnd: 620,
        duration: 0.095,
        gain: 0.024,
        pan,
      });
      scheduleTone(ctx, now, {
        type: 'triangle',
        freqStart: 640,
        freqEnd: 820,
        delay: 0.032,
        duration: 0.075,
        gain: 0.014,
        pan,
      });
      break;

    case 'close':
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 540,
        freqEnd: 310,
        duration: 0.075,
        gain: 0.022,
        pan,
      });
      break;

    case 'drawer-open':
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 280,
        freqEnd: 520,
        duration: 0.11,
        gain: 0.022,
        pan: pan || 0.25,
      });
      break;

    case 'drawer-close':
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 480,
        freqEnd: 260,
        duration: 0.095,
        gain: 0.02,
        pan: pan || 0.25,
      });
      break;

    case 'accordion':
      scheduleTone(ctx, now, {
        type: 'triangle',
        freqStart: 480,
        freqEnd: 610,
        duration: 0.055,
        gain: 0.022,
        pan,
      });
      break;

    case 'key': {
      const idx = Math.max(0, Math.min(10, options?.stepIndex ?? 0));
      const baseFreq = 490 + idx * 42;
      scheduleTone(ctx, now, {
        type: 'triangle',
        freqStart: baseFreq,
        freqEnd: baseFreq * 1.11,
        duration: 0.044,
        gain: 0.025,
        pan,
      });
      break;
    }

    case 'lock-in':
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 587.33, // D5
        duration: 0.09,
        gain: 0.026,
        pan,
      });
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 880, // A5
        delay: 0.055,
        duration: 0.14,
        gain: 0.024,
        pan,
      });
      break;

    case 'scribble-tick':
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 740,
        freqEnd: 1120,
        duration: 0.085,
        gain: 0.025,
        pan,
      });
      scheduleTone(ctx, now, {
        type: 'triangle',
        freqStart: 1318.5, // E6 crisp chime
        delay: 0.05,
        duration: 0.14,
        gain: 0.02,
        pan,
      });
      break;

    case 'pentatonic': {
      const noteIdx = Math.max(
        0,
        Math.min(PENTATONIC_SCALE.length - 1, options?.stepIndex ?? 0),
      );
      const freq = PENTATONIC_SCALE[noteIdx];
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: freq,
        duration: 0.16,
        gain: 0.026,
        pan,
      });
      scheduleTone(ctx, now, {
        type: 'triangle',
        freqStart: freq * 2,
        delay: 0.015,
        duration: 0.1,
        gain: 0.009,
        pan,
      });
      break;
    }

    case 'lamp':
      // Crisp light relay click + gentle neon bloom
      scheduleTone(ctx, now, {
        type: 'triangle',
        freqStart: 920,
        freqEnd: 640,
        duration: 0.032,
        gain: 0.02,
        pan,
      });
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 420,
        freqEnd: 560,
        delay: 0.02,
        duration: 0.09,
        gain: 0.014,
        pan,
      });
      break;

    case 'footstep':
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 165,
        freqEnd: 95,
        duration: 0.055,
        gain: 0.016,
        pan,
      });
      break;

    case 'progress': {
      const ratio = Math.max(0, Math.min(1, options?.progressRatio ?? 0.5));
      const fStart = 340 + ratio * 240;
      const fEnd = fStart * 1.24;
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: fStart,
        freqEnd: fEnd,
        duration: 0.11,
        gain: 0.02,
        pan,
      });
      break;
    }

    case 'tick-roll':
      scheduleTone(ctx, now, {
        type: 'triangle',
        freqStart: 680,
        freqEnd: 520,
        duration: 0.024,
        gain: 0.014,
        pan,
      });
      break;

    case 'success':
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 523.25, // C5
        duration: 0.13,
        gain: 0.032,
        pan,
      });
      scheduleTone(ctx, now, {
        type: 'sine',
        freqStart: 659.25, // E5
        delay: 0.06,
        duration: 0.15,
        gain: 0.032,
        pan,
      });
      scheduleTone(ctx, now, {
        type: 'triangle',
        freqStart: 783.99, // G5
        delay: 0.12,
        duration: 0.21,
        gain: 0.022,
        pan,
      });
      break;

    case 'error':
      scheduleTone(ctx, now, {
        type: 'triangle',
        freqStart: 220,
        freqEnd: 155,
        duration: 0.12,
        gain: 0.036,
        pan,
      });
      scheduleTone(ctx, now, {
        type: 'triangle',
        freqStart: 175,
        freqEnd: 130,
        delay: 0.07,
        duration: 0.13,
        gain: 0.03,
        pan,
      });
      break;
  }
}
