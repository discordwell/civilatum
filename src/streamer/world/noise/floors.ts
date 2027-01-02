import { clamp } from '../../deadwatch/ending/mesh'
import { rng } from '../../../ui/audio/synth'
import type { Floor } from '../types'
import { ALP_FLOORS, type AlpFloor } from './alp/floors'
import { add, ends, hiss, hump, joined, level, loudness, lumps, make, pass, push, RATE, ring, shape, TAU, trimmed, wave } from './dsp'
import type { Mode, Wave } from './dsp'
import { kept } from './shelf'

// What each floor says to a wheel. A strip of it, so many metres long, is what the wheel feels as it runs along; it is
// played as fast as he rolls, so that planks tick faster and the studs purr higher all by themselves. What the floor and
// the cheese do with it, their own ringing, stays at its pitch: that is `body`.

/** The speed at which a strip is written down. */
export const PACE = 8

export interface FloorSound {
  /** Metres in the strip, and what is on it. */
  long: number
  strip(k: Strip): void
  /** Where it rings: [Hz, how sharply, how much], at most three. */
  body: readonly (readonly [f: number, q: number, gain: number])[]
  /** How much one hears of the strip itself, and what of it at a walk and at full speed (Hz). */
  bare: number
  open: readonly [slow: number, fast: number]
  /** How loud, to an ear, at 8 m/s. */
  loud: number
  /** What it adds when something comes down on it. */
  struck: readonly Mode[]
  /** Decibels the thunk is softer or louder on it than its hardness says. */
  thunk?: number
  /** How hard it is, 0 a cloud to 1 glass, and what flies off it. */
  hard: number
  dust?: 'high' | 'low'
}

/** A strip while it is being laid. */
export interface Strip {
  dice: () => number
  /** The end runs into the beginning. */
  noise(low: number, high: number, gain: number, swell?: (metre: number) => number): void
  put(metre: number, w: Wave, gain?: number): void
  /** One after the other about so many metres apart, and never evenly: at a steady speed an even row is one tone that stands for as long as he keeps it. */
  row(each: number, thing: (metre: number) => { w: Wave; gain: number }): void
  /** `n` things at random places. */
  strew(n: number, thing: (i: number) => { w: Wave; gain: number }): void
  long: number
}

const loose = (dice: () => number, power = 3): number => dice() ** power

export const FLOORS: Record<Floor, FloorSound> = {
  // Studs so close together that they purr, on a hollow plate with joints.
  plate: {
    long: 16,
    strip(k) {
      k.row(0.05, () => ({ w: push(3.4, k.dice, 0.1), gain: 0.8 + 0.4 * k.dice() }))
      k.noise(160, 900, 0.006)
    },
    body: [[235, 5, 1.5], [470, 6, 0.8], [1080, 5, 0.35]],
    bare: 0.4, open: [900, 3200], loud: -39, hard: 0.6,
    struck: [[235, 0.16, 0.5], [470, 0.1, 0.35], [1080, 0.05, 0.2]],
  },
  grass: {
    long: 20,
    strip(k) {
      const swell = lumps(k, 0.9)
      k.noise(2200, 6800, 0.022, (m) => 0.25 + 0.75 * swell(m))
      // Tufts that brush by, and now and then a stalk.
      k.strew(k.long * 4.5, () => {
        const w = pass(hiss(0.05 + 0.07 * k.dice(), k.dice), 'band', 2600 + 2600 * k.dice(), 1.1)
        const long = w.length / RATE
        return { w: shape(w, (t) => hump(t / long) ** 2), gain: 0.05 + 0.2 * loose(k.dice, 2) }
      })
      k.strew(k.long * 6, () => ({ w: push(0.4 + 0.4 * k.dice(), k.dice, 0.9), gain: 2 * loose(k.dice) }))
      k.strew(k.long * 0.7, () => ({ w: push(16, k.dice), gain: 6 }))
    },
    body: [[130, 1.2, 0.9], [3400, 0.8, 0.5]],
    bare: 0.7, open: [3800, 9000], loud: -46, hard: 0.15, dust: 'high',
    struck: [[92, 0.09, 0.5]],
  },
  dirt: {
    long: 20,
    strip(k) {
      const swell = lumps(k, 1.6)
      k.noise(60, 420, 0.09, (m) => 0.5 + 0.5 * swell(m))
      k.strew(k.long * 34, () => ({ w: push(0.5 + 1.4 * k.dice(), k.dice, 0.6), gain: 2.4 * loose(k.dice, 5) }))
    },
    body: [[175, 1.4, 1.2], [720, 1.3, 0.8], [2300, 1.4, 0.5]],
    bare: 0.35, open: [2200, 6200], loud: -44, hard: 0.35, dust: 'low',
    struck: [[110, 0.1, 0.5], [230, 0.05, 0.25]],
  },
  // One long hush, with a swell in it like breath.
  sand: {
    long: 24,
    strip(k) {
      const swell = lumps(k, 3)
      k.noise(900, 5200, 0.16, (m) => 0.55 + 0.45 * swell(m))
      k.noise(120, 500, 0.03)
      k.strew(k.long * 90, () => ({ w: push(0.35, k.dice, 0.8), gain: 0.35 * loose(k.dice, 4) }))
    },
    body: [[1500, 0.7, 0.9], [3600, 0.9, 0.5]],
    bare: 0.2, open: [2600, 6500], loud: -45, hard: 0.05, dust: 'high',
    struck: [[74, 0.08, 0.35]],
  },
  // It does not want to let go, and it says so.
  mud: {
    long: 24,
    strip(k) {
      k.noise(80, 380, 0.06, lumps(k, 0.8))
      k.strew(k.long * 0.85, () => {
        const [f, t] = [110 + 150 * k.dice(), 0.05 + 0.06 * k.dice()]
        let a = 0
        const w = make(t, (s) => {
          a += (TAU * f * (1 + 2.6 * (s / t) ** 2)) / RATE
          return Math.sin(a) * hump(s / t) ** 0.7
        })
        return { w, gain: 0.09 + 0.08 * k.dice() }
      })
      k.strew(k.long * 1.3, () => ({ w: ends(pass(hiss(0.035, k.dice), 'band', 900 + 900 * k.dice(), 2.5), 0.02, 0.004), gain: 0.16 }))
    },
    body: [[210, 2, 1], [480, 2.5, 0.8], [1150, 2.2, 0.5]],
    bare: 0.5, open: [1100, 2600], loud: -41, hard: 0.02, dust: 'low',
    struck: [[86, 0.12, 0.5]],
  },
  // Smooth, and every six metres a seam.
  road: {
    long: 25,
    strip(k) {
      k.noise(300, 1300, 0.085)
      k.noise(1300, 3600, 0.012)
      for (let m = 0; m < k.long; m += 6.25) k.put(m, push(3.4, k.dice), 9)
    },
    body: [[110, 1.6, 0.8], [820, 1, 0.8]],
    bare: 0.35, open: [1200, 3200], loud: -46, hard: 0.75,
    struck: [[150, 0.05, 0.3], [900, 0.02, 0.2]],
  },
  // Cobbles: each a little higher or lower than the last.
  stone: {
    long: 21,
    strip(k) {
      k.noise(90, 520, 0.05, lumps(k, 0.8))
      k.noise(900, 2200, 0.004, lumps(k, 0.5))
    },
    body: [[310, 4, 1.3], [870, 5, 1], [1900, 5, 0.6]],
    bare: 0.22, open: [2600, 7000], loud: -41, hard: 0.95,
    struck: [[620, 0.05, 0.45], [1480, 0.035, 0.35], [2950, 0.02, 0.2]],
  },
  // Planks: a tick each, and one of them is loose.
  wood: {
    long: 22,
    // The planks themselves are treads.ts; here is only the hollow under them.
    strip: (k) => k.noise(70, 520, 0.05, lumps(k, 1.3)),
    body: [[172, 5, 1.6], [410, 7, 1.2], [905, 7, 0.7]],
    bare: 0.15, open: [1900, 5200], loud: -41, hard: 0.7,
    struck: [[172, 0.12, 0.55], [410, 0.09, 0.45], [905, 0.05, 0.3], [1660, 0.03, 0.15]],
  },
  metal: {
    long: 18,
    strip(k) {
      k.noise(110, 700, 0.03, lumps(k, 1.6))
      k.strew(k.long * 0.9, () => ({ w: push(0.7, k.dice, 0.3), gain: 0.8 * loose(k.dice) }))
    },
    // The sharper it rang, the more it was one note, whatever he did: which note it is the treads say, and those are in tune.
    body: [[128, 6, 1.6], [617, 8, 2.1], [1493, 9, 1.7]],
    bare: 0.12, open: [3200, 8200], loud: -42, hard: 0.95,
    struck: [[128, 0.5, 0.4], [617, 0.9, 0.3], [1493, 0.7, 0.2], [2711, 0.5, 0.12]],
  },
  // The flutes in it buzz, and the box under it drums.
  card: {
    long: 18,
    strip(k) {
      const swell = lumps(k, 1.1)
      k.row(0.02, (m) => ({ w: push(1.1, k.dice, 0.5), gain: 0.5 * swell(m) }))
      k.strew(k.long * 1.5, () => ({ w: push(6 + 5 * k.dice(), k.dice), gain: 6 + 9 * k.dice() }))
      k.noise(500, 2400, 0.012)
    },
    body: [[118, 3, 0.8], [224, 4, 1.2], [690, 1.6, 0.8]],
    bare: 0.25, open: [1500, 3600], loud: -40, hard: 0.35,
    struck: [[96, 0.16, 0.8], [188, 0.1, 0.5], [520, 0.03, 0.2]],
  },
  // It crackles, by the thousand and never evenly.
  paper: {
    long: 20,
    strip(k) {
      const swell = lumps(k, 0.7)
      k.noise(2600, 8200, 0.018, swell)
      k.strew(k.long * 80, (i) => ({ w: push(0.18 + 0.3 * k.dice(), k.dice, 0.9), gain: 1.6 * loose(k.dice, 6) * (0.3 + swell(i)) }))
    },
    body: [[1250, 1.6, 0.5], [2900, 1.5, 0.9], [5600, 1.5, 0.8]],
    bare: 0.4, open: [6000, 11000], loud: -47, hard: 0.2,
    struck: [[340, 0.03, 0.25], [2300, 0.02, 0.2]],
  },
  cloth: {
    long: 20,
    strip(k) {
      k.noise(90, 520, 0.05, lumps(k, 1.4))
      for (let m = 0; m < k.long; m += 1.25) k.put(m + 0.3 * k.dice(), ends(pass(hiss(0.06, k.dice), 'band', 480, 1), 0.02, 0.035), 0.4)
    },
    body: [[140, 1.4, 0.6], [330, 1.2, 1]],
    bare: 0.35, open: [700, 1700], loud: -46, hard: 0.05,
    struck: [[70, 0.09, 0.5]],
  },
  // It holds on to the rind for a moment, and squeaks when it lets go.
  rubber: {
    long: 24,
    strip(k) {
      k.noise(70, 300, 0.05)
      k.strew(k.long * 0.42, () => {
        const [f, t] = [520 + 260 * k.dice(), 0.05 + 0.05 * k.dice()]
        let a = 0
        const w = make(t, (s) => {
          a += (f * (1 + 0.5 * (s / t))) / RATE
          return (((a % 1) * 2 - 1) * hump(s / t)) ** 1
        })
        return { w, gain: 0.05 + 0.04 * k.dice() }
      })
    },
    body: [[145, 4, 1.4], [700, 2, 0.8], [1500, 3, 0.7]],
    bare: 0.2, open: [1200, 3000], loud: -43, hard: 0.3,
    struck: [[118, 0.14, 0.8], [240, 0.08, 0.35]],
  },
  // Thin and high, like a skate.
  ice: {
    long: 24,
    strip(k) {
      const swell = lumps(k, 2.4)
      k.noise(2600, 7000, 0.06, (m) => 0.35 + 0.65 * swell(m))
      k.strew(k.long * 3, () => ({ w: push(0.25, k.dice, 0.5), gain: 2.2 * loose(k.dice, 4) }))
    },
    body: [[1240, 14, 0.9], [3350, 9, 1.4], [5150, 10, 1]],
    bare: 0.12, open: [5500, 9500], loud: -47, hard: 1,
    struck: [[1240, 0.12, 0.3], [2380, 0.1, 0.25], [4120, 0.06, 0.15]],
  },
  // As a sleeve on a window; the finger on the glass is in the treads.
  glass: {
    long: 24,
    strip(k) {
      k.noise(500, 900, 0.02)
      k.strew(k.long * 5, () => ({ w: push(0.3, k.dice, 0.2), gain: 1.4 * loose(k.dice, 3) }))
      k.noise(2500, 6000, 0.004)
    },
    body: [[698, 9, 1.8], [1862, 11, 1.4], [3520, 14, 1]],
    bare: 0.1, open: [4200, 9000], loud: -44, hard: 1,
    struck: [[1318, 0.5, 0.25], [2960, 0.4, 0.2], [4990, 0.25, 0.12]],
  },
  // Firm, with a film of water on it: it sizzles.
  wet: {
    long: 24,
    strip(k) {
      k.noise(3200, 7600, 0.05, lumps(k, 2))
      k.strew(k.long * 60, () => ({ w: push(0.2, k.dice, 0.8), gain: 0.9 * loose(k.dice, 4) }))
      k.strew(k.long * 0.5, () => ({ w: ends(pass(hiss(0.05, k.dice), 'band', 1300, 2), 0.02, 0.01), gain: 0.2 }))
    },
    body: [[170, 1.5, 0.8], [4200, 1, 0.6]],
    bare: 0.45, open: [4200, 9500], loud: -46, hard: 0.4, dust: 'high',
    struck: [[120, 0.07, 0.45], [1500, 0.02, 0.15]],
  },
  // Next to nothing: air that gives way.
  // Coarse old snow: every turn presses it together, and it creaks.
  snow: {
    long: 24,
    strip(k) {
      const swell = lumps(k, 1.1)
      k.noise(1400, 7000, 0.07, (m) => 0.35 + 0.65 * swell(m))
      k.noise(180, 620, 0.02)
      k.strew(k.long * 120, () => ({ w: push(0.5, k.dice, 0.7), gain: 0.55 * loose(k.dice, 3) }))
      k.row(0.23, () => ({ w: push(1.6, k.dice, 0.6), gain: 0.5 + 0.5 * k.dice() }))
    },
    body: [[840, 1.6, 0.7], [2300, 1.1, 0.7]],
    bare: 0.5, open: [3200, 8200], loud: -44, hard: 0.1, dust: 'high',
    struck: [[88, 0.09, 0.45]],
  },
  cloud: {
    long: 24,
    strip: (k) => k.noise(120, 520, 0.03, lumps(k, 4)),
    body: [[210, 0.8, 0.8]],
    bare: 0.4, open: [420, 900], loud: -49, hard: 0,
    struck: [[60, 0.06, 0.25]],
  },
}
export const FLOOR_IDS = Object.keys(FLOORS) as Floor[]
/** What is under him, for an ear: on the alp one hears more kinds of ground than the ride has to know (alp/floors.ts). */
export type Under = Floor | AlpFloor
export const UNDER_IDS: readonly Under[] = [...FLOOR_IDS, ...(Object.keys(ALP_FLOORS) as AlpFloor[])]
const ALL: Record<Under, FloorSound> = { ...FLOORS, ...ALP_FLOORS }
export const groundOf = (floor: Under): FloorSound => ALL[floor]

/** All of them against the thunk and the band. */
const UNDER = 3.5
/** The strip of a floor, as loud as it is to be at 8 m/s. */
export const stripOf = (floor: Under): Wave => kept(`strip.${floor}`, () => lay(floor))
function lay(floor: Under): Wave {
  const f = ALL[floor]
  const w = wave(f.long / PACE)
  const dice = rng(UNDER_IDS.indexOf(floor) * 977 + 3)
  const k: Strip = {
    dice,
    long: f.long,
    noise(low, high, gain, swell) {
      const seam = Math.round(0.08 * RATE)
      const long = pass(pass(hiss(w.length / RATE + 0.08, dice), 'high', low), 'low', high)
      for (let i = 0; i < w.length; i++) {
        const u = i < seam ? i / seam : 1
        const v = long[i] * Math.sqrt(u) + (u < 1 ? long[w.length + i] * Math.sqrt(1 - u) : 0)
        w[i] += v * gain * (swell ? swell((i / RATE) * PACE) : 1)
      }
    },
    put: (metre, thing, gain = 1) => void add(w, thing, metre / PACE, gain, true),
    row(each, thing) {
      for (let m = 0; m < f.long; m += each * (0.52 + 0.96 * dice())) {
        const { w: t, gain } = thing(m)
        add(w, t, m / PACE, gain, true)
      }
    },
    strew(n, thing) {
      for (let i = 0; i < n; i++) {
        const { w: t, gain } = thing(i)
        add(w, t, (dice() * f.long) / PACE, gain, true)
      }
    },
  }
  f.strip(k)
  // Pushes all go one way; a loudspeaker cannot stay there, and nobody hears what is lower than this.
  w.set(pass(pass(joined(w, w), 'high', 75), 'high', 75).subarray(w.length))
  const gain = 10 ** ((f.loud + UNDER - loudness(rolled(f, w.slice(0, Math.round(1.2 * RATE)), PACE))) / 20)
  for (let i = 0; i < w.length; i++) w[i] *= gain
  return w
}
/** A piece of the strip, played as fast as `v` has it, as it comes out of its body: what rolling.ts builds out of the browser's filters. */
export function rolled(f: FloorSound, x: Wave, v: number): Wave {
  const out = pass(x, 'low', opened(f, v)).map((s) => s * f.bare)
  for (const [hz, q, g] of f.body) add(out, pass(x, 'band', hz, q), 0, g)
  return out
}
/** Up to which pitch one hears the strip itself at this speed. */
export const opened = (f: FloorSound, v: number): number => f.open[0] + (f.open[1] - f.open[0]) * clamp(v / 12, 0, 1.4)

/** So many takes of it. */
export const THUNKS = 5
/**
 * A wheel of cheese as heavy as he is comes down on its cut edge: the weight, the rind, the other edge a blink later, and
 * what the floor says to it. Once a turn, so it is the beat of everything.
 */
export const thunkOn = (floor: Under, n: number): Wave => kept(`thunk.${floor}.${((n % THUNKS) + THUNKS) % THUNKS}`, () => thunk(floor, ((n % THUNKS) + THUNKS) % THUNKS))
function thunk(floor: Under, n: number): Wave {
  const f = ALL[floor]
  const dice = rng(n * 131 + UNDER_IDS.indexOf(floor) * 17 + 1)
  const out = wave(f.hard > 0.9 ? 0.6 : 0.42)
  // Soft ground swallows the knock and leaves the weight.
  const [soft, tune] = [1 - f.hard, 1 + 0.04 * (dice() - 0.5)]
  let a = 0
  // The weight: a kettledrum that somebody holds with his knees.
  add(out, make(0.26, (t) => {
    a += (TAU * tune * (62 + (70 - 18 * soft) * Math.exp(-t * 34))) / RATE
    return Math.sin(a) * Math.min(1, t * 600) * Math.exp(-t * (19 + 7 * soft))
  }), 0.001, 0.42)
  // The rind, a hand on a round loaf: this is what a telephone hears of it, and the note one waits for.
  add(out, ring(push(1.7 + 2 * soft, dice, 0.15), [[165 * tune, 0.36, 0.36], [262 * tune, 0.36, 0.7], [392 * tune, 0.26, 0.6 - 0.15 * soft], [660 * tune, 0.14, 0.34 - 0.15 * soft], [1180, 0.05, 0.16 * f.hard]], 0.4), 0.001, 1.25)
  add(out, ring(push(1.6 + 4 * soft, dice), f.struck.map(([hz, t, g]) => [hz * (0.98 + 0.04 * dice()), t, g * 0.35] as Mode), 0.5), 0.001, 0.8)
  if (f.dust) add(out, shape(pass(hiss(0.13, dice), 'band', f.dust === 'high' ? 3000 : 900, 0.7), (t) => Math.min(1, t * 120) * Math.exp(-t * 34)), 0.001, 0.12)
  return trimmed(level(out, -27 - 3 * soft + (f.thunk ?? 0), 0.55))
}
