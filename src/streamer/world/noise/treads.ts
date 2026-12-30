import { rng } from '../../../ui/audio/synth'
import type { Floor } from '../types'
import { add, ends, hiss, hump, level, make, pass, push, RATE, ring, shape, TAU, trimmed, wave } from './dsp'
import type { Mode, Wave } from './dsp'
import { kept } from './shelf'

// What the road says eight times a turn. The wheel cranks the tune eight sixteenths a turn as well, so whatever he rolls over plays
// along: planks tock like a marimba that nobody has tuned, studs purr, sand is a shaker, cobbles are two halves of a coconut.
// Under it lies the bed of the floor (floors.ts), which only hums and hushes.

type Dice = () => number
interface Tread {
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

const TREADS: Record<Floor, Tread | null> = {
  // Five or six studs, one after the other, and the hollow plate under them.
  plate: {
    loud: -37, note: 58, beat: LEVEL,
    make(dice) {
      const out = wave(0.16)
      const n = 5 + Math.floor(dice() * 2)
      for (let i = 0; i < n; i++) add(out, ring(push(1.9, dice, 0.12), off(dice, [[233, 0.035, 0.9], [466, 0.022, 0.55], [940, 0.012, 0.22]]), 0.09), i * 0.0125, (0.5 + 0.5 * hump((i + 1) / (n + 1))) * (0.8 + 0.4 * dice()))
      return pass(out, 'low', 2600)
    },
  },
  wood: {
    loud: -34, note: 60, beat: LEVEL,
    make: (dice) => {
      const w = ring(push(1.5, dice, 0.15), off(dice, [[261.6, 0.13, 1], [640, 0.05, 0.4], [1032, 0.05, 0.32], [1880, 0.02, 0.1], [131, 0.07, 0.35]]), 0.18)
      return add(w, puff(dice, 0.02, 1500, 0.8), 0, 0.1)
    },
  },
  stone: {
    loud: -35, beat: [1, 0.7, 0.85, 0.7, 0.95, 0.7, 0.85, 0.75],
    make: (dice) => {
      const k = 0.88 + 0.26 * dice()
      const w = ring(push(1.1, dice, 0.3), off(dice, [[410 * k, 0.035, 0.7], [742 * k, 0.045, 1], [1460 * k, 0.022, 0.35], [2700 * k, 0.01, 0.1]]), 0.09)
      return add(w, puff(dice, 0.03, 900, 0.7), 0.002, 0.16)
    },
  },
  metal: {
    loud: -36, note: 60, beat: LEVEL,
    make: (dice) => ring(push(1.4, dice, 0.1), off(dice, [[261.6, 0.32, 0.9], [523.6, 0.2, 0.5], [1441, 0.13, 0.16], [2620, 0.06, 0.06], [130.8, 0.14, 0.4]]), 0.36),
  },
  card: {
    loud: -36, note: 46, beat: [1, 0.5, 0.8, 0.55, 0.9, 0.5, 0.85, 0.7],
    make: (dice) => {
      const w = ring(push(4.5, dice, 0.4), off(dice, [[116.5, 0.075, 1], [226, 0.05, 0.6], [470, 0.025, 0.3], [1090, 0.01, 0.12]]), 0.12)
      for (let i = 0; i < 6; i++) add(w, push(0.7, dice, 0.6), 0.004 + 0.007 * i, 0.12 * dice())
      return w
    },
  },
  grass: {
    loud: -42, beat: SWISH,
    make: (dice) => {
      const w = pass(puff(dice, 0.11 + 0.04 * dice(), 2700 + 900 * dice(), 0.7, 0.7), 'low', 6000)
      for (let i = 0; i < 5; i++) add(w, push(0.6 + 0.5 * dice(), dice, 0.8), 0.07 * dice(), 0.35 * dice())
      return add(w, ring(push(9, dice), [[104, 0.05, 0.5]], 0.09), 0, 0.5)
    },
  },
  dirt: {
    loud: -38, beat: [1, 0.55, 0.8, 0.6, 0.9, 0.55, 0.8, 0.65],
    make: (dice) => {
      const w = wave(0.13)
      for (let i = 0; i < 26; i++) { const u = dice(); add(w, ring(push(0.5 + 0.8 * dice(), dice, 0.6), [[620 + 1500 * dice(), 0.006 + 0.008 * dice(), 0.6]], 0.02), 0.085 * u, hump(0.15 + 0.85 * u) * dice() ** 1.5) }
      return add(pass(w, 'low', 4200), ring(push(6, dice), [[128, 0.05, 0.6], [235, 0.03, 0.4]], 0.09), 0, 0.8)
    },
  },
  sand: {
    loud: -43, beat: SWISH,
    make: (dice) => pass(puff(dice, 0.13 + 0.03 * dice(), 3300 + 600 * dice(), 0.6, 0.62), 'low', 6500),
  },
  mud: {
    loud: -37, beat: [1, 0, 0.6, 0.3, 0.8, 0, 0.7, 0.4],
    make: (dice) => {
      const [f, t] = [150 + 130 * dice(), 0.05 + 0.05 * dice()]
      let p = 0
      const w = make(t, (s) => ((p += (TAU * f * (1 + 2.2 * (s / t) ** 2)) / RATE), Math.sin(p) * hump(s / t) ** 0.7))
      return add(add(wave(0.14), w, 0.01), puff(dice, 0.06, 780, 1.2), 0, 0.3)
    },
  },
  // Smooth: only where two pieces of it meet.
  road: { loud: -41, beat: [1, 0, 0.35, 0, 0.7, 0, 0.35, 0.2], make: (dice) => add(ring(push(3.2, dice, 0.2), off(dice, [[172, 0.045, 0.9], [355, 0.025, 0.4], [820, 0.01, 0.12]]), 0.08), puff(dice, 0.05, 1100, 0.7), 0, 0.12) },
  paper: {
    loud: -42, beat: [1, 0.5, 0.8, 0.4, 0.9, 0.5, 0.7, 0.6],
    make: (dice) => { const w = wave(0.12); for (let i = 0; i < 34; i++) add(w, push(0.2 + 0.25 * dice(), dice, 0.9), 0.1 * dice() ** 1.3, dice() ** 3); return pass(pass(w, 'high', 900), 'low', 6800) },
  },
  cloth: { loud: -42, beat: SWISH, make: (dice) => add(ring(push(10, dice, 0.5), off(dice, [[122, 0.05, 1], [240, 0.03, 0.4]]), 0.09), puff(dice, 0.08, 1300, 0.6), 0, 0.2) },
  rubber: {
    loud: -37, note: 53, beat: [1, 0.3, 0.7, 0.35, 0.9, 0.3, 0.7, 0.5],
    make: (dice) => { let p = 0; const w = make(0.13, (t) => ((p += (TAU * 174.6 * (1 + 0.4 * Math.exp(-t * 60))) / RATE), (Math.sin(p) + 0.3 * Math.sin(2 * p)) * Math.min(1, t * 700) * Math.exp(-t * 34))); return add(w, puff(dice, 0.02, 900, 1), 0, 0.15) },
  },
  ice: { loud: -42, note: 84, beat: SWISH, make: (dice) => add(pass(puff(dice, 0.1, 5200, 0.8, 0.6), 'low', 9000), ring(push(0.4, dice, 0.1), [[1046.5, 0.09, 0.4], [2890, 0.05, 0.16]], 0.12), 0, 0.35) },
  // Each a glass with a little more water in it than the one before.
  glass: { loud: -38, note: 72, beat: LEVEL, make: (dice) => ring(push(0.9, dice, 0.05), off(dice, [[523.25, 0.4, 1], [1213, 0.16, 0.2], [2222, 0.08, 0.08]]), 0.42) },
  wet: { loud: -41, beat: SWISH, make: (dice) => { const w = pass(puff(dice, 0.1, 3600, 0.6, 0.6), 'low', 7000); for (let i = 0; i < 3; i++) { const f = 900 + 1500 * dice(); let p = 0; add(w, make(0.02, (t) => ((p += (TAU * f * (1 + 22 * t)) / RATE), Math.sin(p) * Math.exp(-t * 170))), 0.07 * dice(), 0.35) } return w } },
  cloud: { loud: -46, beat: SWISH, make: (dice) => puff(dice, 0.16, 520, 0.7) },
}
/** So many of each, none like the other. */
const TAKES = 6
const treadOf = (floor: Floor, take: number): Wave => kept(`tread.${floor}.${take}`, () => {
  const x = TREADS[floor]!
  return ends(trimmed(level(pass(x.make(rng(take * 59 + floor.length * 7 + floor.charCodeAt(0))), 'low', 5200), x.loud - 4, 0.5)), 0.0006, 0.012)
})
export interface Trod { w: Wave; gain: number; rate: number }
/** The `i`th sixteenth he rolls over a floor; `chord` is what the band plays at the moment, if it plays. */
export function tread(floor: Floor, i: number, v: number, chord: readonly number[] | null): Trod | null {
  const x = TREADS[floor]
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
export const treads = (floor: Floor): void => { if (TREADS[floor]) for (let n = 0; n < TAKES; n++) treadOf(floor, n) }
