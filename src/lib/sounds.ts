/**
 * Sound Effects — Web Audio API
 * Professional synthesized sounds, no external assets.
 * Honors the `nti-settings` Zustand store.
 */

import { isSoundEnabledNow } from "@/lib/settings-store";

let _ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!_ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      _ctx = new Ctor();
    }
    if (_ctx.state === "suspended") void _ctx.resume();
    return _ctx;
  } catch {
    return null;
  }
}

/** True iff the user has enabled sound effects. Defaults to ON. */
export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return isSoundEnabledNow();
  } catch {
    return true;
  }
}

interface ToneOpts {
  freq: number;
  duration: number;
  type?: OscillatorType;
  gain?: number;
  attack?: number;
  decay?: number;
  delay?: number;
  sweepTo?: number; // frequency sweep target
}

function tone({
  freq,
  duration,
  type = "sine",
  gain = 0.15,
  attack = 0.005,
  decay = 0.1,
  delay = 0,
  sweepTo,
}: ToneOpts) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (sweepTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, sweepTo), now + duration);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  } catch {
    /* ignore */
  }
}

function noise(duration: number, gain = 0.1, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2000;
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  } catch {
    /* ignore */
  }
}

// === Public API ===

export function playDiceRoll() {
  if (!isSoundEnabled()) return;
  // Wooden clatter: 3 quick noise bursts + descending tones
  noise(0.08, 0.08, 0);
  noise(0.06, 0.06, 0.08);
  noise(0.05, 0.05, 0.15);
  tone({ freq: 800, sweepTo: 200, duration: 0.15, type: "triangle", gain: 0.08 });
  tone({ freq: 600, sweepTo: 150, duration: 0.2, type: "triangle", gain: 0.06, delay: 0.1 });
}

export function playDiceLand() {
  if (!isSoundEnabled()) return;
  noise(0.1, 0.12, 0);
  tone({ freq: 150, duration: 0.1, type: "sine", gain: 0.1 });
}

export function playMove() {
  if (!isSoundEnabled()) return;
  // Soft click as token hops
  tone({ freq: 1200, duration: 0.04, type: "square", gain: 0.06 });
  tone({ freq: 900, duration: 0.06, type: "sine", gain: 0.04, delay: 0.03 });
}

export function playCapture() {
  if (!isSoundEnabled()) return;
  // Dramatic descending sweep + impact
  tone({ freq: 600, sweepTo: 80, duration: 0.4, type: "sawtooth", gain: 0.18 });
  noise(0.2, 0.15, 0.05);
  tone({ freq: 100, duration: 0.3, type: "sine", gain: 0.15, delay: 0.1 });
  // Second hit
  tone({ freq: 400, sweepTo: 60, duration: 0.3, type: "sawtooth", gain: 0.12, delay: 0.15 });
}

export function playWin() {
  if (!isSoundEnabled()) return;
  // Triumphant fanfare: C-E-G-C major chord arpeggio
  const notes = [523, 659, 784, 1047];
  notes.forEach((f, i) => {
    tone({ freq: f, duration: 0.4, type: "triangle", gain: 0.15, delay: i * 0.12 });
    tone({ freq: f * 2, duration: 0.4, type: "sine", gain: 0.08, delay: i * 0.12 });
  });
  // Final chord
  tone({ freq: 523, duration: 0.8, type: "triangle", gain: 0.12, delay: 0.5 });
  tone({ freq: 659, duration: 0.8, type: "triangle", gain: 0.12, delay: 0.5 });
  tone({ freq: 784, duration: 0.8, type: "triangle", gain: 0.12, delay: 0.5 });
}

export function playLose() {
  if (!isSoundEnabled()) return;
  // Sad descending tones
  tone({ freq: 400, sweepTo: 200, duration: 0.5, type: "sine", gain: 0.12 });
  tone({ freq: 300, sweepTo: 150, duration: 0.6, type: "sine", gain: 0.1, delay: 0.2 });
}

export function playBonus() {
  if (!isSoundEnabled()) return;
  // Coin sound: two quick ascending metallic pings
  tone({ freq: 1200, duration: 0.1, type: "sine", gain: 0.12 });
  tone({ freq: 1800, duration: 0.15, type: "sine", gain: 0.1, delay: 0.08 });
  tone({ freq: 2400, duration: 0.2, type: "sine", gain: 0.08, delay: 0.16 });
}

export function playButton() {
  if (!isSoundEnabled()) return;
  tone({ freq: 1000, duration: 0.03, type: "square", gain: 0.04 });
}

export function playNotification() {
  if (!isSoundEnabled()) return;
  tone({ freq: 880, duration: 0.15, type: "sine", gain: 0.1 });
  tone({ freq: 1320, duration: 0.2, type: "sine", gain: 0.08, delay: 0.1 });
}

export function playTurnStart() {
  if (!isSoundEnabled()) return;
  // Your turn! — gentle attention chime
  tone({ freq: 660, duration: 0.12, type: "sine", gain: 0.1 });
  tone({ freq: 880, duration: 0.15, type: "sine", gain: 0.08, delay: 0.1 });
}

// Backwards-compat alias (older code referenced playClick).
export const playClick = playButton;
