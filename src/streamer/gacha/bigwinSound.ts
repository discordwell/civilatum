// Gacha Gamblor's big win, heard: a score of beats at seconds of the show (bigwin.ts), made with the store-free
// synth. The tune speeds up and climbs a key with every name, as the counter does; it stops dead while the counter
// sticks, and the slam brings the machine's own fanfare and a rain of coins.
import { bell, leveled, mtof, noise, rng, tone } from '../../ui/audio/synth'
import type { Out } from '../../ui/audio/synth'
import { BIG_WIN_SEC, COUNT_FROM, COUNT_TO, LEAVE, SLAM, TIERS, climb, tierAt, whenBeat } from './bigwin'
import type { BigWin } from './bigwin'
import { brass, landing } from './sound'

export interface Beat {
  /** Seconds into the show. */
  t: number
  play: (o: Out, at: number) => void
}

/** Two beats of each: the four chords everybody knows, in semitones from the key. */
const CHORDS = [
  [0, 4, 7],
  [7, 11, 14],
  [9, 12, 16],
  [5, 9, 12],
] as const
const KEY = 60
/** The run over a chord, in steps of its notes: up, and up again. */
const RUN = [0, 1, 2, 3, 1, 2, 3, 4]

const kick = (o: Out, t: number, peak: number) => tone(o, { t, f: 150, to: 44, glide: 0.09, d: 0.2, a: 0.002, peak })
const hat = (o: Out, t: number, peak: number) => noise(o, { t, d: 0.04, peak, hp: 8000 })
const clap = (o: Out, t: number, peak: number) => noise(o, { t, d: 0.12, peak, bp: 1700, q: 0.9, send: 0.25 })
const coinDrop = (o: Out, t: number, m: number, peak: number, pan: number) => {
  bell(o, { t, f: mtof(m), ratio: 3.5, index: 1, d: 0.12, peak: peak * 0.7, pan })
  bell(o, { t: t + 0.045, f: mtof(m + 5), ratio: 3.5, index: 0.9, d: 0.26, peak, pan, send: 0.2 })
}

/** The n-th note over a chord, going on into the next octave. */
const over = (chord: readonly number[], n: number): number => chord[n % chord.length]! + 12 * Math.floor(n / chord.length)

/** Against the other games, by the running game's own loudness (2026-12-28): a jackpot is as loud as a match won. */
const LEVEL = 1.35

export function bigWinScore(w: Pick<BigWin, 'slot' | 'id'>): Beat[] {
  const out: Beat[] = []
  const add = (t: number, play: Beat['play']) => void out.push({ t, play })
  const tiers = TIERS[w.slot]
  const jackpot = w.slot === 'jackpot'
  const r = rng(w.id * 7919 + 17)

  // The ball is in: a boom, then the machine holds its breath and something starts to rise.
  add(0, (o, t) => {
    tone(o, { t, f: 130, to: 34, glide: 0.5, d: jackpot ? 1.1 : 0.8, a: 0.003, peak: 0.26 })
    noise(o, { t, d: 0.9, peak: 0.1, hp: 1500, send: 0.5 })
    bell(o, { t, f: mtof(KEY + 24), ratio: 2, index: 1.6, d: 1.3, peak: 0.09, send: 0.5 })
  })
  add(0.35, (o, t) => {
    const d = COUNT_FROM - 0.35
    tone(o, { t, f: mtof(KEY - 12), to: mtof(KEY + 12), type: 'sawtooth', a: d * 0.9, d: d * 0.1, peak: 0.045, lp: 400, lpTo: 3200, send: 0.3 })
    noise(o, { t, a: d * 0.92, d: d * 0.08, peak: 0.06, bp: 700, bpTo: 5200, q: 1.2 })
  })

  // Each name slams in. The last one has the slam to itself.
  tiers.slice(0, -1).forEach((tier, i) => {
    const key = KEY + i * 2
    add(tier.at, (o, t) => {
      tone(o, { t, f: 140, to: 42, glide: 0.25, d: 0.4, a: 0.002, peak: 0.2 + i * 0.015 })
      noise(o, { t, d: 0.8, peak: 0.07 + i * 0.012, hp: 3000, send: 0.4 })
      for (const m of [0, 4, 7, 12]) brass(o, t, key + m, 0.16, 0.022 + i * 0.003)
      for (let n = 0; n < 6; n++) bell(o, { t: t + 0.03 * n, f: mtof(key + 12 + over(CHORDS[0], n)), ratio: 2, index: 1.1, d: 0.4, peak: 0.05, pan: n * 0.2 - 0.5, send: 0.3 })
    })
  })

  // The tune under the counter: sixteenths that speed up, with more of the band at every name.
  for (let step = 0; whenBeat(step / 4) < COUNT_TO - 0.03; step++) {
    const t = whenBeat(step / 4)
    const up = climb(t)
    const tier = tierAt(w.slot, t + 0.01)
    const beat = Math.floor(step / 4)
    const chord = CHORDS[Math.floor(beat / 2) % CHORDS.length]!
    const key = KEY + tier * 2
    const len = whenBeat((step + 1) / 4) - t
    const on = step % 4
    const pan = r() * 1.2 - 0.6
    const loud = 0.8 + 0.8 * up
    add(t, (o, at) => {
      if (on === 0 && step > 0) kick(o, at, 0.17 * loud)
      if (on === 2) hat(o, at, 0.045 * loud)
      if (tier >= 1 && on === 0 && beat % 2 === 1) clap(o, at, 0.1 * loud)
      if (tier >= 1 && on % 2 === 0)
        tone(o, { t: at, f: mtof(key - 24 + chord[0] + (on === 2 ? 12 : 0)), type: 'sawtooth', a: 0.004, d: len * 1.7, peak: 0.1 * loud, lp: 900, lpTo: 300 })
      if (tier >= 2 && step % 8 % 3 === 0) for (const m of chord) brass(o, at, key + m, len * 0.4, 0.016 * loud)
      if (tier >= 3) tone(o, { t: at, f: mtof(key + 24 + over(chord, step % 6)), type: 'square', a: 0.003, d: len * 0.9, peak: 0.02 * loud, lp: 4200, pan: -pan })
      // The counter's own sound: a bell for every sixteenth, climbing two octaves on the way up.
      bell(o, { t: at, f: mtof(key + 12 + over(chord, RUN[step % 8]!)), ratio: 2, index: 0.9, d: 0.16, peak: 0.075 * loud, pan: pan * 0.4, send: 0.12 })
      if (r() < 0.15 + 0.6 * up) coinDrop(o, at + len * 0.5, 88 + Math.floor(r() * 5) * 2, 0.03 + 0.025 * up, pan)
    })
  }

  // The hush: one heartbeat, and a breath drawn in.
  add(COUNT_TO + 0.05, (o, at) => kick(o, at, 0.16))
  add(COUNT_TO + 0.1, (o, at) => {
    const d = SLAM - COUNT_TO - 0.18
    noise(o, { t: at, a: d * 0.95, d: d * 0.05, peak: 0.09, bp: 500, bpTo: 6000, q: 0.9 })
  })

  // The slam: the machine's own fanfare for the slot, on top of a second boom, and the coins come down.
  add(SLAM, (o, at) => {
    landing(o, at, w.slot, 0)
    if (jackpot) return
    noise(o, { t: at, d: 1.3, peak: 0.06, hp: 1800, send: 0.5 })
    for (const [when, chord, hold] of [
      [0, CHORDS[1], 0.07],
      [0.2, CHORDS[1], 0.07],
      [0.42, CHORDS[0], 0.8],
    ] as const)
      for (const m of [...chord, chord[0] + 12]) brass(o, at + when, KEY + m, hold, 0.02)
  })
  // The tag after it: two chords up, and home.
  ;[CHORDS[3], CHORDS[1], [12, 16, 19]].forEach((chord, i) => {
    add(SLAM + 1.35 + i * 0.3, (o, at) => {
      kick(o, at, 0.2)
      for (const m of [...chord, chord[0]! + 12]) brass(o, at, KEY + m, i === 2 ? 0.6 : 0.12, jackpot ? 0.028 : 0.024)
    })
  })
  const rain = jackpot ? 0.055 : 0.085
  for (let at = SLAM + 0.3; at < LEAVE + 0.35; at += rain * (0.6 + 0.8 * r())) {
    const m = 86 + Math.floor(r() * 8) * 2
    const pan = r() * 1.6 - 0.8
    const fade = Math.min(1, (LEAVE + 0.5 - at) / 1.2)
    add(at, (o, t) => coinDrop(o, t, m, 0.032 * fade, pan))
  }
  // The coins run out, down the scale, and a last one.
  for (let i = 0; i < 9; i++) add(LEAVE + i * 0.06, (o, at) => coinDrop(o, at, 96 - i * 3, 0.03 - i * 0.002, i * 0.16 - 0.6))
  add(BIG_WIN_SEC - 0.25, (o, at) => coinDrop(o, at, 91, 0.06, 0))

  return out.sort((a, b) => a.t - b.t).map(({ t, play }) => ({ t, play: (o, at) => play(leveled(o, LEVEL), at) }))
}
