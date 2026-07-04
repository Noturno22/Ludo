/**
 * Sound Effects — Web Audio API
 * --------------------------------
 * Lightweight, no external assets. All effects synthesized with oscillators.
 * Honors the shared `nti-settings` Zustand store (so toggles made in
 * SettingsScreen / ProfileScreen are reflected immediately everywhere).
 * Safe to call from server components — the AudioContext is created lazily
 * on the client.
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
    // Some browsers start the context in a suspended state until a user gesture.
    if (_ctx.state === "suspended") {
      void _ctx.resume();
    }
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
  delay?: number;
  sweep?: number; // frequency delta over duration
}

function tone({
  freq,
  duration,
  type = "sine",
  gain = 0.15,
  delay = 0,
  sweep = 0,
}: ToneOpts) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (sweep !== 0) {
      osc.frequency.linearRampToValueAtTime(
        Math.max(20, freq + sweep),
        t0 + duration,
      );
    }
    // Envelope: quick attack, exponential decay
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  } catch {
    /* ignore — audio is best-effort */
  }
}

function chord(freqs: number[], duration: number, type: OscillatorType = "triangle") {
  for (const f of freqs) {
    tone({ freq: f, duration, type, gain: 0.09 });
  }
}

/** Short ascending beep — used when the dice is rolled. */
export function playDiceRoll() {
  if (!isSoundEnabled()) return;
  tone({ freq: 280, duration: 0.09, type: "square", gain: 0.1, sweep: 320 });
  tone({ freq: 420, duration: 0.1, type: "square", gain: 0.09, delay: 0.06, sweep: 380 });
  tone({ freq: 580, duration: 0.12, type: "triangle", gain: 0.08, delay: 0.13, sweep: 200 });
}

/** Tiny click — used when a token moves. */
export function playMove() {
  if (!isSoundEnabled()) return;
  tone({ freq: 520, duration: 0.06, type: "triangle", gain: 0.12 });
  tone({ freq: 740, duration: 0.05, type: "sine", gain: 0.07, delay: 0.04 });
}

/** Descending buzz — used when one token captures another. */
export function playCapture() {
  if (!isSoundEnabled()) return;
  tone({ freq: 440, duration: 0.18, type: "sawtooth", gain: 0.12, sweep: -260 });
  tone({ freq: 220, duration: 0.22, type: "square", gain: 0.1, delay: 0.08, sweep: -120 });
}

/** Triumphant chord — used when a player wins. */
export function playWin() {
  if (!isSoundEnabled()) return;
  // C5, E5, G5, C6 — major triad + octave
  chord([523.25, 659.25, 783.99, 1046.5], 0.5, "triangle");
  tone({ freq: 1318.51, duration: 0.45, type: "sine", gain: 0.07, delay: 0.12 });
}

/** Coin / bonus sound — used for daily bonus & achievement unlock. */
export function playBonus() {
  if (!isSoundEnabled()) return;
  tone({ freq: 988, duration: 0.08, type: "square", gain: 0.1 });
  tone({ freq: 1319, duration: 0.12, type: "square", gain: 0.1, delay: 0.07 });
  tone({ freq: 1568, duration: 0.16, type: "triangle", gain: 0.08, delay: 0.14 });
}

/** Soft pop — used for misc UI confirmations (kept for future use). */
export function playClick() {
  if (!isSoundEnabled()) return;
  tone({ freq: 660, duration: 0.05, type: "sine", gain: 0.08 });
}
