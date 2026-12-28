// Gacha Gamblor's sounds, synthesized through the store-free synth. Each one schedules its voices at time `t` into
// `o`. The pegs play a falling pentatonic run, so any number of balls at once still sounds like music.
import { bell, mallet, mtof, noise, rng, tone } from '../../ui/audio/synth'
import type { Out } from '../../ui/audio/synth'
import type { Slot } from './types'

/** Two coins in the slot and the lever's clack. A ×10 rattles a handful in. */
export function coin(o: Out, t: number, many: boolean): void {
  const n = many ? 6 : 1
  const r = rng(Math.floor(t * 1000))
  for (let i = 0; i < n; i++) {
    const at = t + i * 0.035 + r() * 0.012
    bell(o, { t: at, f: mtof(96 + (i % 3) * 2), ratio: 3.5, index: 1.1, d: 0.14, peak: many ? 0.05 : 0.07, pan: r() * 0.4 - 0.2 })
  }
  bell(o, { t: t + 0.05, f: mtof(103), ratio: 3.5, index: 0.9, d: 0.22, peak: 0.05 })
  // The lever: a dull clack and a thump.
  noise(o, { t: t + 0.01, d: 0.04, peak: 0.16, bp: 1400, q: 1.4 })
  tone(o, { t: t + 0.01, f: 150, to: 62, glide: 0.07, d: 0.1, a: 0.002, peak: 0.22 })
}

/** The chute lets a ball go: a soft pop. */
export function release(o: Out, t: number): void {
  tone(o, { t, f: 620, to: 300, glide: 0.05, d: 0.07, a: 0.002, peak: 0.05 })
}

// A falling C major pentatonic, one note per row: a ball plays a little run on its way down.
const PEG_NOTES = [88, 86, 84, 81, 79, 76, 74, 72]

/** A ball strikes a peg in `row`, at stereo position `pan`. */
export function peg(o: Out, t: number, row: number, pan: number): void {
  const m = PEG_NOTES[Math.max(0, Math.min(PEG_NOTES.length - 1, row))]!
  mallet(o, { t, f: mtof(m), peak: 0.045, d: 0.18, pan, send: 0.12 })
  noise(o, { t, d: 0.012, peak: 0.03, hp: 5000, pan })
}

/** A ball clips the Jackpot's rim: a bright ping, then a cartoon "aww". */
export function nearMiss(o: Out, t: number, pan: number): void {
  bell(o, { t, f: mtof(100), ratio: 3.5, index: 1.4, d: 0.25, peak: 0.09, pan })
  const wah = (at: number, f: number, len: number, vib?: [number, number]) =>
    tone(o, { t: at, f, to: f * 0.94, type: 'sawtooth', a: 0.02, hold: len * 0.5, d: len * 0.5, peak: 0.07, bp: 500, bpTo: 1200, q: 2.2, vib })
  wah(t + 0.38, mtof(67), 0.2)
  wah(t + 0.62, mtof(63), 0.5, [6, 30])
}

/** A ball lands. The rarer the slot, the bigger the noise. */
export function landing(o: Out, t: number, slot: Slot, pan: number): void {
  const up = (notes: number[], step: number, peak: number, d: number) =>
    notes.forEach((m, i) => bell(o, { t: t + i * step, f: mtof(m), ratio: 2, index: 1.2, d, peak, pan: pan * 0.6, send: 0.3 }))
  switch (slot) {
    case 'common':
      // Into the felt: a soft knock and a small coin back.
      tone(o, { t, f: 210, to: 120, glide: 0.05, d: 0.09, a: 0.002, peak: 0.12, pan })
      noise(o, { t, d: 0.05, peak: 0.06, lp: 700, pan })
      bell(o, { t: t + 0.03, f: mtof(91), ratio: 3.5, index: 0.8, d: 0.12, peak: 0.03, pan })
      return
    case 'rare':
      tone(o, { t, f: 210, to: 120, glide: 0.05, d: 0.09, a: 0.002, peak: 0.1, pan })
      bell(o, { t, f: mtof(88), ratio: 3.5, index: 1.2, d: 0.3, peak: 0.08, pan })
      bell(o, { t: t + 0.07, f: mtof(95), ratio: 3.5, index: 1.2, d: 0.45, peak: 0.08, pan })
      return
    case 'epic':
      tone(o, { t, f: 180, to: 90, glide: 0.08, d: 0.16, a: 0.002, peak: 0.2, pan })
      up([76, 81, 84, 88], 0.055, 0.12, 0.5)
      noise(o, { t: t + 0.1, a: 0.04, d: 0.5, peak: 0.05, hp: 6000, send: 0.4 })
      return
    case 'legendary':
      tone(o, { t, f: 120, to: 48, glide: 0.3, d: 0.45, a: 0.003, peak: 0.32 })
      up([72, 76, 79, 84, 88, 91, 96], 0.045, 0.13, 0.7)
      for (const m of [60, 64, 67, 72]) tone(o, { t: t + 0.3, f: mtof(m), type: 'sawtooth', a: 0.05, hold: 0.35, d: 0.8, peak: 0.035, lp: 2600, lpTo: 900, send: 0.35 })
      noise(o, { t: t + 0.25, a: 0.1, d: 1.0, peak: 0.07, hp: 6500, send: 0.5 })
      return
    case 'jackpot':
      jackpot(o, t)
  }
}

/** Synth brass: two detuned saws through a filter that opens on the attack. */
export function brass(o: Out, t: number, m: number, hold: number, peak: number): void {
  for (const det of [-8, 8]) tone(o, { t, f: mtof(m), type: 'sawtooth', detune: det, a: 0.025, hold, d: 0.4, peak, lp: 3800, lpTo: 1200, send: 0.25 })
}

/** The big one: a boom, a crash, brass hits and a long shower of bells. About three seconds. */
function jackpot(o: Out, t: number): void {
  tone(o, { t, f: 110, to: 38, glide: 0.5, d: 0.7, a: 0.003, peak: 0.45 })
  noise(o, { t, d: 1.6, peak: 0.16, hp: 1800, send: 0.5 })
  for (const [at, notes] of [
    [0, [67, 71, 74, 79]],
    [0.22, [67, 71, 74, 79]],
    [0.5, [72, 76, 79, 84]],
  ] as const) {
    for (const m of notes) brass(o, t + at, m, at === 0.5 ? 0.9 : 0.08, 0.045)
  }
  const r = rng(77)
  for (let i = 0; i < 26; i++) {
    const m = [84, 86, 88, 91, 93, 96, 98, 100][Math.floor(r() * 8)]!
    bell(o, { t: t + 0.5 + i * 0.07 + r() * 0.03, f: mtof(m), ratio: 3.5, index: 1, d: 0.35, peak: 0.04, pan: r() * 1.4 - 0.7, send: 0.35 })
  }
  noise(o, { t: t + 0.5, a: 0.3, hold: 0.6, d: 1.4, peak: 0.05, hp: 7000, send: 0.6 })
}

/** Knuckles on the inside of the glass. */
export function knock(o: Out, t: number): void {
  tone(o, { t, f: 460, to: 330, glide: 0.03, d: 0.07, a: 0.001, peak: 0.16 })
  tone(o, { t, f: 1240, to: 1100, glide: 0.02, d: 0.05, a: 0.001, peak: 0.05 })
  noise(o, { t, d: 0.02, peak: 0.07, bp: 2100, q: 1.2 })
}

/** Claude Auto-Spin is bought (lever.ts has the seconds): the till, his feet on the way up, the lever, and his hat. */
export function hired(o: Out, t: number): void {
  noise(o, { t, d: 0.05, peak: 0.12, bp: 2600, q: 1 })
  for (const [at, m] of [
    [0.05, 88],
    [0.13, 95],
  ] as const) bell(o, { t: t + at, f: mtof(m), ratio: 3.5, index: 1.4, d: 0.5, peak: 0.1, send: 0.2 })
  for (let i = 0; i < 6; i++) mallet(o, { t: t + 0.2 + i * 0.13, f: mtof(60 + i * 3), peak: 0.09, d: 0.08, pan: 0.3 })
  tone(o, { t: t + 1.05, f: 170, to: 80, glide: 0.06, d: 0.12, a: 0.002, peak: 0.2, pan: 0.3 })
  noise(o, { t: t + 1.32, d: 0.05, peak: 0.18, bp: 1400, q: 1.4, pan: 0.3 })
  tone(o, { t: t + 1.32, f: 150, to: 58, glide: 0.08, d: 0.14, a: 0.002, peak: 0.26, pan: 0.3 })
  for (const [at, m] of [
    [1.36, 79],
    [1.44, 84],
    [1.52, 88],
    [2.4, 100],
  ] as const) bell(o, { t: t + at, f: mtof(m), ratio: 2, index: 1.2, d: 0.5, peak: 0.09, pan: 0.3, send: 0.3 })
}

/** Refused: no money, or the chute is full. */
export function deny(o: Out, t: number): void {
  tone(o, { t, f: 140, type: 'square', d: 0.09, peak: 0.06, lp: 900 })
  tone(o, { t: t + 0.1, f: 104, type: 'square', d: 0.14, peak: 0.06, lp: 900 })
}
