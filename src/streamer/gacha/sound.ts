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

// ---------- left or right (duel/) ----------

/** One note more for every right call in a row: C major, up and up. */
const ROW_NOTES = [72, 74, 76, 79, 81, 84, 86, 88, 91, 96]

/** Called right, the `n`th in a row: its note, and from three on the chord it stands on. */
export function right(o: Out, t: number, n: number): void {
  const m = ROW_NOTES[Math.min(n, ROW_NOTES.length) - 1]!
  bell(o, { t, f: mtof(m), ratio: 2, index: 1.5, d: 0.7, peak: 0.16, send: 0.25 })
  bell(o, { t: t + 0.05, f: mtof(m + 12), ratio: 3.5, index: 0.8, d: 0.35, peak: 0.06, send: 0.3 })
  tone(o, { t, f: mtof(m - 24), type: 'triangle', a: 0.004, d: 0.2, peak: 0.16 })
  if (n < 3) return
  for (const k of n >= 7 ? [-12, -8, -5, 0] : n >= 5 ? [-12, -5, 0] : [-12, -5]) brass(o, t + 0.02, m + k, 0.05, 0.02 + 0.003 * n)
  if (n >= 5) noise(o, { t, a: 0.02, d: 0.4, peak: 0.04, hp: 6000, send: 0.4 })
}

/** Called wrong: he laughs, "heh heh heh heh", and the `was` that were in a row come down from peg to peg. */
export function wrong(o: Out, t: number, was: number): void {
  const heh = (at: number, f: number, peak: number) => {
    noise(o, { t: at, d: 0.035, peak: peak * 0.5, bp: 1900, q: 1 })
    tone(o, { t: at + 0.015, f, to: f * 0.8, glide: 0.1, type: 'sawtooth', a: 0.012, hold: 0.045, d: 0.07, peak, bp: 720, bpTo: 480, q: 3 })
    tone(o, { t: at + 0.015, f, to: f * 0.8, glide: 0.1, type: 'sawtooth', a: 0.012, hold: 0.045, d: 0.07, peak: peak * 0.5, bp: 1250, q: 5 })
  }
  const n = was >= 3 ? 6 : 4
  for (let i = 0; i < n; i++) heh(t + 0.12 + i * 0.135, 236 - i * 13 + (i % 2) * 16, 0.16)
  tone(o, { t, f: 190, to: 92, glide: 0.16, type: 'square', d: 0.22, a: 0.003, peak: 0.07, lp: 1100 })
  if (was < 1) return
  for (let i = 0; i < 4 + Math.min(4, was); i++) mallet(o, { t: t + 0.1 + 0.9 * Math.sqrt((i + 1) / 9), f: mtof(76 - i * 3), peak: 0.07, d: 0.16, pan: i % 2 ? 0.25 : -0.25, send: 0.15 })
  if (was >= 3) tone(o, { t: t + 1, f: 90, to: 44, glide: 0.2, d: 0.35, a: 0.003, peak: 0.28 })
}

/** Said: the half lights up. */
export function called(o: Out, t: number, side: number): void {
  tone(o, { t, f: 330, to: 660, glide: 0.07, type: 'triangle', a: 0.003, d: 0.12, peak: 0.12, pan: side * 0.5 })
  noise(o, { t, a: 0.03, d: 0.16, peak: 0.05, bp: 900, bpTo: 3200, q: 1, pan: side * 0.5 })
}

/** Called while the last one is still at the top: a key that does not go down. */
export function notYet(o: Out, t: number): void {
  tone(o, { t, f: 190, to: 150, glide: 0.04, type: 'triangle', a: 0.002, d: 0.06, peak: 0.07, lp: 700 })
}

/** Sunglasses land on his nose. */
export function shades(o: Out, t: number): void {
  noise(o, { t, a: 0.12, d: 0.12, peak: 0.05, bp: 3000, bpTo: 900, q: 1.2 })
  tone(o, { t: t + 0.27, f: 900, to: 420, glide: 0.03, d: 0.06, a: 0.001, peak: 0.12 })
  bell(o, { t: t + 0.42, f: mtof(103), ratio: 3.5, index: 1.2, d: 0.6, peak: 0.06, send: 0.4 })
}

/** The glint in one glass: a very small, very high ting. */
export function glint(o: Out, t: number): void {
  bell(o, { t, f: mtof(108), ratio: 3.5, index: 0.6, d: 0.25, peak: 0.022, send: 0.3 })
}

/** He turns on his heel. */
export function turns(o: Out, t: number): void {
  noise(o, { t, a: 0.08, d: 0.14, peak: 0.26, bp: 500, bpTo: 1500, q: 1.4 })
  tone(o, { t: t + 0.04, f: 1500, to: 1950, glide: 0.09, d: 0.1, a: 0.02, peak: 0.05 })
}

/** His heart, at seven and more: two dull beats. */
export function heart(o: Out, t: number): void {
  for (const at of [0, 0.16]) tone(o, { t: t + at, f: 74, to: 42, glide: 0.08, d: 0.14, a: 0.004, peak: at ? 0.2 : 0.28 })
}

/** The shutter comes down with all the noise a shutter can make. `t` is when it begins, `fall` how long it falls. */
export function shutter(o: Out, t: number, fall: number): void {
  // Every slat rattles past the box, faster and faster.
  for (let i = 0; i < 22; i++) {
    const at = t + fall * Math.sqrt(i / 22)
    noise(o, { t: at, d: 0.03, peak: 0.11 + 0.006 * i, bp: 1700 + (i % 3) * 420, q: 2.4, pan: (i % 2) * 0.3 - 0.15 })
    tone(o, { t: at, f: 320 + (i % 4) * 47, type: 'square', d: 0.025, a: 0.001, peak: 0.04, bp: 1400, q: 1.5 })
  }
  // It hits the floor, and comes down twice more on its bounce.
  for (const [after, k] of [[0, 1], [0.17, 0.55], [0.31, 0.3]] as const) {
    const hit = t + fall + after
    noise(o, { t: hit, d: 0.9 * k + 0.1, peak: 0.31 * k, lp: 1500, send: 0.4 })
    noise(o, { t: hit, d: 0.2, peak: 0.17 * k, bp: 2300, q: 0.7 })
    tone(o, { t: hit + 0.004, f: 96, to: 40, glide: 0.3, d: 0.7 * k + 0.1, a: 0.004, hold: 0.05, peak: 0.26 * k })
    for (const [f, d] of [[211, 1.3], [347, 1], [523, 0.8], [811, 0.5]] as const) bell(o, { t: hit, f: f * (1 + after / 8), ratio: 1.41, index: 3, d: d * k, peak: 0.065 * k, send: 0.3 })
  }
  // And every slat has to say something about it.
  for (let i = 0; i < 14; i++) noise(o, { t: t + fall + 0.1 + i * 0.045, d: 0.03, peak: 0.15 * (1 - i / 14), bp: 1700 + i * 80, q: 2.6, pan: (i % 2) * 0.5 - 0.25 })
}

/** From behind it: something is walked into. */
export function thud(o: Out, t: number): void {
  tone(o, { t, f: 130, to: 60, glide: 0.08, d: 0.16, a: 0.002, peak: 0.32 })
  for (const f of [233, 419]) bell(o, { t, f, ratio: 1.41, index: 2.4, d: 0.35, peak: 0.05, send: 0.2 })
  noise(o, { t: t + 0.02, d: 0.1, peak: 0.12, bp: 1300, q: 1.6 })
}

/** A slat is lifted, and dropped. */
export function slat(o: Out, t: number, up: boolean): void {
  if (up) tone(o, { t, f: 700, to: 1150, glide: 0.12, type: 'sawtooth', d: 0.14, a: 0.02, peak: 0.03, bp: 1500, q: 6 })
  else noise(o, { t, d: 0.05, peak: 0.16, bp: 1600, q: 2 })
}

/** And up it goes, and a cheap little fanfare: under new management. */
export function reopens(o: Out, t: number, rise: number): void {
  for (let i = 0; i < 14; i++) noise(o, { t: t + rise * (i / 14) ** 1.4, d: 0.03, peak: 0.1, bp: 1500 + (i % 3) * 300, q: 2.4 })
  const at = t + rise + 0.1
  for (const [d, m] of [[0, 67], [0.14, 72], [0.28, 76], [0.46, 79]] as const) tone(o, { t: at + d, f: mtof(m), type: 'square', a: 0.01, hold: d > 0.4 ? 0.3 : 0.06, d: 0.1, peak: 0.05, lp: 2400, vib: d > 0.4 ? [6, 25] : undefined })
}

/** Refused: no money, or the chute is full. */
export function deny(o: Out, t: number): void {
  tone(o, { t, f: 140, type: 'square', d: 0.09, peak: 0.06, lp: 900 })
  tone(o, { t: t + 0.1, f: 104, type: 'square', d: 0.14, peak: 0.06, lp: 900 })
}
