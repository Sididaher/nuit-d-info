// Tiny procedural sound generator (Web Audio). No audio files, no licensing issues.

let ctx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;
let muted: boolean | null = null;
const MUTE_KEY = "casse-site:muted";

export function isMuted(): boolean {
  if (muted === null) {
    try { muted = window.localStorage.getItem(MUTE_KEY) === "1"; } catch { muted = false; }
  }
  return muted;
}

/** Mutes every sound (remembered across visits). */
export function setMuted(v: boolean): void {
  muted = v;
  try { window.localStorage.setItem(MUTE_KEY, v ? "1" : "0"); } catch { /* ignore */ }
}

/** Returns the shared AudioContext (created lazily, must follow a user gesture). */
export function audio(): AudioContext | null {
  if (typeof window === "undefined" || isMuted()) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function envelope(c: AudioContext, gain: number, start: number, dur: number): GainNode {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  g.connect(c.destination);
  return g;
}

export interface ToneOpts { freq: number; to?: number; dur: number; type?: OscillatorType; gain?: number; delay?: number }

export function tone({ freq, to, dur, type = "square", gain = 0.12, delay = 0 }: ToneOpts): void {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  o.connect(envelope(c, gain, t, dur));
  o.start(t);
  o.stop(t + dur + 0.02);
}

export interface NoiseOpts { dur: number; gain?: number; delay?: number; lowpass?: number }

export function noise({ dur, gain = 0.15, delay = 0, lowpass = 8000 }: NoiseOpts): void {
  const c = audio();
  if (!c) return;
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const f = c.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = lowpass;
  src.connect(f);
  f.connect(envelope(c, gain, t, dur));
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}
