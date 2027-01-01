import { rng } from '../../../ui/audio/synth'
import type { Floor } from '../types'
import { ALP_TREADS } from './alp/floors'
import { add, ends, grain, hiss, hump, level, make, pass, push, RATE, ring, shape, TAU, trimmed, wave } from './dsp'
import type { Mode, Wave } from './dsp'
import type { Under } from './floors'
import { kept } from './shelf'

// What the road says eight times a turn. The wheel cranks the tune eight sixteenths a turn as well, so whatever he rolls over plays
// along: planks tock like a marimba that nobody has tuned, studs purr, sand is a shaker, cobbles are two halves of a coconut.
// Under it lies the bed of the floor (floors.ts), which only hums and hushes.

type Dice = () => number
export interface Tread {
  make(dice: Dice): Wave
  loud: number
  /** The note it has as it is made, for a floor that has one: it then plays what the band plays. */
  note?: number
  /** How even it is, by eighths of a turn. */
  beat: readonly number[]
}
const LEVEL = [1, 0.55, 0.75, 0.6, 0.92, 0.55, 0.75, 0.7]
const SWISH = [1, 0.25, 0.7, 0.35, 0.9, 0.25, 0.75, 0.45]
const puff = (dice: Dice, sec: number, hz: number, q: number, skew = 1): Wave => shape(pass(hiss(sec, dice), 'band', hz, q), (t) => hump((t / sec) ** skew) ** 1.6)
const off = (dice: Dice, modes: readonly Mode[]): Mode[] => modes.map(([f, t, g]) => [f * (0.985 + 0.03 * dice()), t * (0.85 + 0.3 * dice()), g * (0.65 + 0.6 * dice())])

/** What brushes by: long and soft, and one runs into the next. */
const swish = (dice: Dice, hz: number, q: number, sec = 0.2): Wave => pass(puff(dice, sec + 0.04 * dice(), hz * (0.9 + 0.2 * dice()), q, 0.8), 'low', hz * 2.2)
const TREADS: Record<Floor, Tread | null> = {
  // Five or six studs, one after the other, and the hollow plate under them.
  plate: {
    loud: -38, note: 58, beat: LEVEL,
    make(dice) {
      const out = wave(0.2)
      const n = 5 + Math.floor(dice() * 2)
      for (let i = 0; i < n; i++) add(out, ring(push(1.5, dice, 0.12), off(dice, [[233, 0.07, 0.6], [466, 0.06, 0.8], [932, 0.035, 0.4], [1500, 0.015, 0.12]]), 0.1), i * 0.0125, (0.5 + 0.5 * hump((i + 1) / (n + 1))) * (0.8 + 0.4 * dice()))
      return out
    },
  },
  wood: {
    loud: -35, note: 60, beat: LEVEL,
    make: (dice) => add(ring(push(1.1, dice, 0.15), off(dice, [[261.6, 0.24, 0.8], [523, 0.13, 0.55], [1032, 0.075, 0.4], [1880, 0.03, 0.12], [131, 0.12, 0.2], ...grain(dice, 300, 4200, 10, 0.07, 0.8, 0.5).map(([f, t, g]) => [f, t, 0.5 * g] as Mode)]), 0.26), puff(dice, 0.02, 1500, 0.8), 0, 0.12),
  },
  // Clip and clop.
  stone: {
    loud: -36, beat: [1, 0.55, 0.85, 0.55, 0.95, 0.55, 0.85, 0.6],
    make: (dice) => {
      const k = dice() < 0.5 ? 0.86 : 1.08
      return add(ring(push(1.1, dice, 0.2), off(dice, [[520 * k, 0.09, 0.8], [905 * k, 0.08, 0.8], [1640 * k, 0.035, 0.25], ...grain(dice, 600, 4600, 9, 0.05, 0.7, 0.4).map(([f, t, g]) => [f, t, 0.45 * g] as Mode)]), 0.13), puff(dice, 0.03, 900, 0.7), 0.002, 0.12)
    },
  },
  metal: {
    loud: -37, note: 60, beat: LEVEL,
    make: (dice) => ring(push(1.2, dice, 0.1), off(dice, [[261.6, 0.5, 0.7], [523.6, 0.36, 0.6], [1441, 0.2, 0.2], [2620, 0.1, 0.07], [130.8, 0.2, 0.2]]), 0.5),
  },
  card: {
    loud: -38, note: 58, beat: [1, 0.5, 0.8, 0.55, 0.9, 0.5, 0.85, 0.7],
    make: (dice) => add(ring(push(2.6, dice, 0.5), off(dice, [[116.5, 0.1, 0.5], [233, 0.09, 0.8], [430, 0.06, 0.6], [790, 0.03, 0.3]]), 0.14), puff(dice, 0.05, 1150, 0.7), 0, 0.16),
  },
  grass: {
    loud: -44, beat: SWISH,
    // Forty blades bend and let go, one after the other, and under them it is soft: a hush alone is a radio without a station.
    make: (dice) => {
      const w = pass(puff(dice, 0.11 + 0.03 * dice(), 1900, 0.5, 0.6), 'low', 3600).map((v) => 0.35 * v)
      const out = add(wave(0.2), w)
      for (let i = 0; i < 40; i++) { const u = dice() ** 1.3; add(out, ring(push(0.15 + 0.25 * dice(), dice, 0.9), [[1100 + 2500 * dice(), 0.004 + 0.008 * dice(), 0.7]], 0.014), 0.005 + 0.15 * u, 1.6 * dice() ** 2.2 * (1 - 0.6 * u)) }
      return add(out, ring(push(7, dice, 0.3), [[128, 0.06, 0.8], [240, 0.04, 0.4]], 0.09), 0, 1.1)
    },
  },
  dirt: {
    loud: -40, beat: [1, 0.55, 0.8, 0.6, 0.9, 0.55, 0.8, 0.65],
    make: (dice) => {
      const w = wave(0.17)
      for (let i = 0; i < 30; i++) { const u = dice(); add(w, ring(push(0.7 + 0.8 * dice(), dice, 0.5), [[650 + 1500 * dice(), 0.012 + 0.01 * dice(), 0.6]], 0.03), 0.12 * u, hump(0.12 + 0.86 * u) * dice() ** 1.4) }
      return add(pass(w, 'low', 3000), ring(push(5, dice), [[235, 0.06, 0.5]], 0.09), 0, 0.4)
    },
  },
  // Grains, a hundred at once, and each step ends before the next begins.
  sand: {
    loud: -45, beat: SWISH,
    make: (dice) => {
      const out = wave(0.18)
      for (let i = 0; i < 130; i++) { const u = dice(); add(out, ring(push(0.1 + 0.12 * dice(), dice, 0.9), [[1200 + 2200 * dice(), 0.004, 0.7]], 0.006), 0.16 * u, hump(0.06 + 0.9 * u ** 0.75) * dice() ** 1.5) }
      return add(add(out, shape(pass(hiss(0.16, dice), 'band', 1100, 0.5), (t) => hump((t / 0.16) ** 0.7) ** 1.4), 0, 0.03), ring(push(9, dice, 0.3), [[110, 0.05, 0.8], [220, 0.04, 0.4]], 0.07), 0, 0.9)
    },
  },
  mud: {
    loud: -38, beat: [1, 0, 0.6, 0.3, 0.8, 0, 0.7, 0.4],
    make: (dice) => {
      const [f, t] = [150 + 130 * dice(), 0.05 + 0.05 * dice()]
      let p = 0
      const w = make(t, (s) => ((p += (TAU * f * (1 + 2.2 * (s / t) ** 2)) / RATE), Math.sin(p) * hump(s / t) ** 0.7))
      return add(add(wave(0.14), w, 0.01), puff(dice, 0.06, 780, 1.2), 0, 0.3)
    },
  },
  // Smooth: only where two pieces of it meet.
  road: { loud: -42, beat: [1, 0, 0.35, 0, 0.7, 0, 0.35, 0.2], make: (dice) => add(ring(push(2.4, dice, 0.2), off(dice, [[206, 0.09, 0.7], [412, 0.06, 0.55], [820, 0.025, 0.2]]), 0.11), puff(dice, 0.06, 950, 0.7), 0, 0.12) },
  paper: {
    loud: -45, beat: [1, 0.5, 0.8, 0.4, 0.9, 0.5, 0.7, 0.6],
    make: (dice) => { const w = wave(0.16); for (let i = 0; i < 26; i++) add(w, ring(push(0.4 + 0.3 * dice(), dice, 0.7), [[900 + 1500 * dice(), 0.006, 0.6]], 0.012), 0.13 * dice() ** 1.2, dice() ** 2.4); return pass(w, 'low', 3600) },
  },
  cloth: { loud: -44, beat: SWISH, make: (dice) => add(ring(push(6, dice, 0.4), off(dice, [[150, 0.08, 0.7], [290, 0.06, 0.6]]), 0.1), swish(dice, 900, 0.6), 0, 0.3) },
  rubber: {
    loud: -38, note: 53, beat: [1, 0.3, 0.7, 0.35, 0.9, 0.3, 0.7, 0.5],
    make: (dice) => { let p = 0; const w = make(0.16, (t) => ((p += (TAU * 174.6 * (1 + 0.4 * Math.exp(-t * 60))) / RATE), (Math.sin(p) + 0.55 * Math.sin(2 * p) + 0.2 * Math.sin(3 * p)) * Math.min(1, t * 700) * Math.exp(-t * 30))); return add(w, puff(dice, 0.02, 900, 1), 0, 0.15) },
  },
  ice: { loud: -44, note: 84, beat: SWISH, make: (dice) => add(swish(dice, 2200, 0.7), ring(push(0.5, dice, 0.1), [[1046.5, 0.2, 0.5], [2890, 0.07, 0.1]], 0.2), 0, 0.4) },
  // Each a glass with a little more water in it than the one before.
  glass: { loud: -39, note: 72, beat: LEVEL, make: (dice) => ring(push(0.9, dice, 0.05), off(dice, [[523.25, 0.6, 1], [1213, 0.2, 0.2], [2222, 0.08, 0.08]]), 0.6) },
  wet: { loud: -44, beat: SWISH, make: (dice) => { const w = swish(dice, 1300, 0.45); for (let i = 0; i < 4; i++) { const f = 600 + 900 * dice(); let p = 0; add(w, make(0.03, (t) => ((p += (TAU * f * (1 + 18 * t)) / RATE), Math.sin(p) * Math.exp(-t * 120))), 0.12 * dice(), 0.4) } return w } },
  snow: { loud: -44, beat: SWISH, make: (dice) => swish(dice, 1500, 0.8, 0.2) },
  cloud: { loud: -48, beat: SWISH, make: (dice) => swish(dice, 480, 0.6, 0.26) },
}
const ALL: Record<Under, Tread | null> = { ...TREADS, ...ALP_TREADS }
/** So many of each, none like the other. */
const TAKES = 6
const treadOf = (floor: Under, take: number): Wave => kept(`tread.${floor}.${take}`, () => {
  const x = ALL[floor]!
  return ends(trimmed(level(pass(x.make(rng(take * 59 + floor.length * 7 + floor.charCodeAt(0))), 'low', 5200), x.loud - 2, 0.5)), 0.0006, 0.012)
})
export interface Trod { w: Wave; gain: number; rate: number }
/** The `i`th sixteenth he rolls over a floor; `chord` is what the band plays at the moment, if it plays. */
export function tread(floor: Under, i: number, v: number, chord: readonly number[] | null): Trod | null {
  const x = ALL[floor]
  const k = ((i % 8) + 8) % 8
  // On a wild ride down it is only every other one.
  if (!x || !x.beat[k] || (v > 12.5 && k % 2)) return null
  const dice = rng((i * 7919) | 0)
  const w = treadOf(floor, Math.floor(dice() * TAKES))
  let rate = 0.95 + 0.1 * dice()
  if (x.note !== undefined) {
    const keys = chord ?? [60, 64, 67, 69]
    const key = keys[[0, 2, 1, 2, 0, 1, 2, 1][k]! % keys.length]!
    rate = 2 ** ((((((key - x.note) % 12) + 18) % 12) - 6) / 12)
  }
  return { w, rate, gain: x.beat[k]! * (0.82 + 0.36 * dice()) }
}
export const treads = (floor: Under): void => { if (ALL[floor]) for (let n = 0; n < TAKES; n++) treadOf(floor, n) }
