import { add, ends, grain, hiss, hump, lumps, make, pass, push, RATE, ring, shape, TAU, wave } from '../dsp'
import type { Mode, Wave } from '../dsp'
import type { FloorSound } from '../floors'
import type { Tread } from '../treads'

// What he rolls on, on the alp: more kinds of ground than the ride has to know (`Floor`). Which of them it is says ground.ts. As on the island each is a strip that is played as fast as he rolls (../floors.ts), and over that what it says eight times a turn
// (../treads.ts), so that it plays along with the tune.

export type AlpFloor = 'earth' | 'turf' | 'flag' | 'rock' | 'board' | 'shingle' | 'moss' | 'gravel' | 'washed' | 'snow' | 'hay' | 'tin' | 'hide'

type Dice = () => number
const loose = (dice: Dice, power = 3): number => dice() ** power
const puff = (dice: Dice, sec: number, hz: number, q: number, skew = 1): Wave => shape(pass(hiss(sec, dice), 'band', hz, q), (t) => hump((t / sec) ** skew) ** 1.6)
const off = (dice: Dice, modes: readonly Mode[]): Mode[] => modes.map(([f, t, g]) => [f * (0.985 + 0.03 * dice()), t * (0.85 + 0.3 * dice()), g * (0.65 + 0.6 * dice())])
/** A pebble: small, hard and dry, it touches another one and is gone. */
const pebble = (dice: Dice, low: number, high: number): Wave => { const hz = low * (high / low) ** dice(); return ring(push(0.15 + 180 / hz, dice, 0.5), [[hz, 0.006 + 9 / hz, 1], [hz * 1.83, 0.004 + 5 / hz, 0.45]], 0.02) }
/** Cold snow gives way a grain at a time, and so often a second that it is a tone, the only one a ground has. */
function crisp(dice: Dice, sec: number, hz: number): Wave {
  const out = wave(sec + 0.02)
  for (let t = 0.001; t < sec;) {
    const u = t / sec
    add(out, ring(push(0.22, dice, 0.9), [[1500 + 900 * dice(), 0.007, 0.7], [3300 + 1500 * dice(), 0.004, 0.45]], 0.012), t, (0.4 + 0.6 * dice()) * hump(Math.min(1, u * 0.95 + 0.05)) ** 0.7)
    t += (1 + 0.32 * (dice() - 0.5)) / (hz * (0.82 + 0.5 * u))
  }
  return out
}
/** A straw that bends until it cracks. */
const straw = (dice: Dice): Wave => ring(push(0.12 + 0.2 * dice(), dice, 0.9), [[1300 + 2700 * dice(), 0.005 + 0.012 * dice(), 1], [600 + 500 * dice(), 0.006, 0.4]], 0.02)

export const ALP_FLOORS: Record<AlpFloor, FloorSound> = {
  // Trodden for two hundred years, with a little grit on it that one hears under the rind.
  earth: {
    long: 23,
    strip(k) {
      const swell = lumps(k, 1.9)
      k.noise(70, 380, 0.09, (m) => 0.45 + 0.55 * swell(m))
      k.strew(k.long * 11, () => ({ w: pebble(k.dice, 1100, 4200), gain: 0.55 * loose(k.dice, 5) }))
      k.strew(k.long * 0.5, () => ({ w: pebble(k.dice, 700, 1600), gain: 0.9 * k.dice() }))
    },
    body: [[150, 1.3, 1.5], [520, 1.1, 0.7], [1900, 0.9, 0.25]],
    bare: 0.4, open: [2400, 6800], loud: -45, thunk: -3, hard: 0.4, dust: 'low',
    struck: [[104, 0.11, 0.55], [215, 0.06, 0.3]],
  },
  // Short, thick, wet at its foot: a hand over a beard.
  turf: {
    long: 21,
    strip(k) {
      const swell = lumps(k, 1.2)
      k.noise(700, 3600, 0.02, (m) => 0.3 + 0.7 * swell(m))
      k.noise(80, 260, 0.05, lumps(k, 0.8))
      k.strew(k.long * 7, () => { const w = puff(k.dice, 0.05 + 0.08 * k.dice(), 1500 + 1700 * k.dice(), 1); return { w, gain: 0.05 + 0.13 * loose(k.dice, 2) } })
    },
    body: [[120, 1.2, 1], [1900, 0.8, 0.5]],
    bare: 0.6, open: [2300, 5600], loud: -48, thunk: -4, hard: 0.12, dust: 'high',
    struck: [[86, 0.1, 0.55]],
  },
  // Worn smooth, a slab eight metres long, a joint with moss in it, and the next one lies a finger lower.
  flag: {
    long: 24,
    strip(k) {
      k.noise(120, 760, 0.05, lumps(k, 2.2))
      k.noise(1700, 5200, 0.006, lumps(k, 1.4))
      k.strew(k.long * 4, () => ({ w: pebble(k.dice, 1500, 4200), gain: 0.35 * loose(k.dice, 4) }))
      for (const [m, g] of [[0.4, 1], [8.6, 0.8], [15.9, 1.1]] as const) k.put(m, push(2.2, k.dice, 0.3), 11 * g), k.put(m + 0.21, push(1.5, k.dice, 0.3), 14 * g)
    },
    body: [[265, 2.6, 1], [820, 3, 0.9], [2150, 3, 0.45]],
    bare: 0.3, open: [2200, 6400], loud: -44, thunk: -1, hard: 0.92,
    struck: [[395, 0.06, 0.45], [1120, 0.04, 0.35], [2460, 0.02, 0.18]],
  },
  // As it grew: it grates.
  rock: {
    long: 19,
    strip(k) {
      const swell = lumps(k, 0.7)
      k.noise(110, 640, 0.055, swell)
      k.noise(1100, 4200, 0.011, (m) => swell(m) ** 2)
      k.strew(k.long * 11, () => ({ w: pebble(k.dice, 900, 3400), gain: 0.6 * loose(k.dice, 3) }))
    },
    body: [[230, 2.2, 1.1], [760, 2.6, 0.9], [1850, 2.6, 0.55]],
    bare: 0.3, open: [2500, 6900], loud: -43, thunk: -1, hard: 0.95,
    struck: [[540, 0.05, 0.45], [1330, 0.035, 0.35], [2800, 0.02, 0.2]],
  },
  // Three metres wide and as old as the house, and under them it is empty.
  board: {
    long: 24,
    strip(k) {
      k.noise(60, 420, 0.055, lumps(k, 1.6))
      k.strew(k.long * 0.4, () => ({ w: push(5 + 3 * k.dice(), k.dice, 0.3), gain: 6 + 7 * k.dice() }))
      k.strew(k.long * 3, () => ({ w: push(0.5, k.dice, 0.6), gain: 0.8 * loose(k.dice) }))
    },
    body: [[112, 4, 1.8], [262, 5, 1.2], [560, 4, 0.4]],
    bare: 0.08, open: [1200, 3200], loud: -41, hard: 0.65,
    struck: [[112, 0.2, 0.65], [231, 0.13, 0.5], [518, 0.08, 0.3], [1040, 0.04, 0.16]],
  },
  // Split larch, one over the other, held by stones: every one of them is loose, and says so to its neighbour.
  shingle: {
    long: 20,
    strip(k) {
      k.noise(180, 900, 0.03, lumps(k, 0.9))
      k.strew(k.long * 5.5, () => ({ w: ring(push(0.6 + 0.6 * k.dice(), k.dice, 0.3), [[620 + 900 * k.dice(), 0.022, 0.8], [1700 + 1600 * k.dice(), 0.012, 0.5]], 0.04), gain: 0.5 * loose(k.dice, 2) }))
    },
    body: [[340, 3, 1.1], [880, 3.4, 0.9], [2100, 3, 0.6]],
    bare: 0.35, open: [2600, 7000], loud: -42, thunk: -2, hard: 0.7,
    struck: [[330, 0.06, 0.5], [790, 0.05, 0.45], [1630, 0.03, 0.3], [2900, 0.018, 0.16]],
  },
  // One could sleep in it. That one rolls at all one knows only because everything else has become quiet.
  moss: {
    long: 24,
    strip(k) {
      k.noise(60, 240, 0.05, lumps(k, 3.4))
      k.strew(k.long * 1.1, () => ({ w: puff(k.dice, 0.1 + 0.1 * k.dice(), 420 + 300 * k.dice(), 0.8), gain: 0.05 + 0.08 * k.dice() }))
    },
    body: [[95, 1, 1], [310, 0.9, 0.5]],
    bare: 0.3, open: [600, 1300], loud: -55, thunk: -11, hard: 0,
    struck: [[58, 0.1, 0.5]],
  },
  // Each pebble as large as his fist.
  gravel: {
    long: 20,
    strip(k) {
      const swell = lumps(k, 0.5)
      k.strew(k.long * 62, (i) => ({ w: pebble(k.dice, 760, 4300), gain: 0.9 * loose(k.dice, 3) * (0.35 + swell(i * 0.016)) }))
      k.noise(120, 500, 0.035, swell)
    },
    body: [[210, 1.4, 0.7], [1350, 1.3, 0.9], [3100, 1.4, 0.7]],
    bare: 0.4, open: [3000, 7600], loud: -42, thunk: -4, hard: 0.5, dust: 'low',
    struck: [[160, 0.05, 0.35], [1450, 0.03, 0.4], [2900, 0.02, 0.3]],
  },
  // The same in the water: rounder, darker, and between two stones it smacks.
  washed: {
    long: 22,
    strip(k) {
      const swell = lumps(k, 0.6)
      k.strew(k.long * 34, (i) => ({ w: pebble(k.dice, 520, 2300), gain: 0.8 * loose(k.dice, 3) * (0.35 + swell(i * 0.03)) }))
      k.noise(2400, 6400, 0.018, lumps(k, 1.1))
      k.strew(k.long * 2.6, () => { const [f, t] = [430 + 700 * k.dice(), 0.03 + 0.04 * k.dice()]; let a = 0; return { w: make(t, (s) => ((a += (TAU * f * (1 + 1.6 * (s / t) ** 2)) / RATE), Math.sin(a) * hump(s / t))), gain: 0.09 + 0.1 * k.dice() } })
    },
    body: [[190, 1.5, 0.8], [900, 1.3, 0.9], [3400, 1, 0.5]],
    bare: 0.45, open: [3200, 7800], loud: -42, thunk: -5, hard: 0.35, dust: 'high',
    struck: [[130, 0.07, 0.45], [980, 0.03, 0.3]],
  },
  // Old snow, frozen in the night.
  snow: {
    long: 22,
    strip(k) {
      const swell = lumps(k, 0.8)
      k.strew(k.long * 90, (i) => ({ w: ring(push(0.18, k.dice, 0.9), [[1700 + 2400 * k.dice(), 0.005, 0.8]], 0.008), gain: 0.55 * loose(k.dice, 3) * (0.3 + swell(i * 0.011)) }))
      k.noise(260, 900, 0.03, swell)
    },
    body: [[300, 1.6, 1.2], [820, 1.8, 1.2], [2300, 1.3, 0.3]],
    bare: 0.4, open: [2600, 5600], loud: -45, thunk: -6, hard: 0.1, dust: 'high',
    struck: [[92, 0.07, 0.45], [480, 0.03, 0.25]],
  },
  hay: {
    long: 21,
    strip(k) {
      const swell = lumps(k, 0.9)
      k.strew(k.long * 46, (i) => ({ w: straw(k.dice), gain: 1.1 * loose(k.dice, 4) * (0.3 + swell(i * 0.022)) }))
      k.noise(900, 3800, 0.022, swell)
      k.noise(70, 220, 0.03)
    },
    body: [[130, 1, 0.5], [2600, 1, 0.6], [4600, 1.2, 0.7]],
    bare: 0.7, open: [4200, 9500], loud: -47, thunk: -8, hard: 0.03, dust: 'high',
    struck: [[78, 0.08, 0.4]],
  },
  // A milk can, from inside: the whole belly of it speaks.
  tin: {
    long: 19,
    strip(k) {
      k.noise(60, 540, 0.05, lumps(k, 1.5))
      k.strew(k.long * 1.6, () => ({ w: push(3 + 3 * k.dice(), k.dice, 0.4), gain: 3 + 5 * k.dice() }))
      k.strew(k.long * 5, () => ({ w: push(0.4, k.dice, 0.4), gain: 0.5 * loose(k.dice) }))
    },
    body: [[98, 5, 1.5], [418, 8, 1.7], [1290, 9, 1.5]],
    bare: 0.2, open: [3200, 8800], loud: -38, hard: 0.95,
    struck: [[98, 0.7, 0.6], [161, 0.55, 0.45], [247, 0.8, 0.4], [418, 0.5, 0.25], [963, 0.45, 0.16], [2140, 0.3, 0.1]],
  },
  // Short hair over something as large as a hill, warm, and it gives.
  hide: {
    long: 24,
    strip(k) {
      k.noise(50, 210, 0.07, lumps(k, 2.6))
      k.noise(800, 2600, 0.01, lumps(k, 1))
    },
    body: [[84, 1.5, 1.3], [205, 1.3, 0.7]],
    bare: 0.4, open: [900, 2000], loud: -50, thunk: -6, hard: 0,
    struck: [[64, 0.16, 0.8], [118, 0.09, 0.35]],
  },
}

const EVEN = [1, 0.5, 0.72, 0.55, 0.9, 0.5, 0.72, 0.62], SWISH = [1, 0.25, 0.65, 0.35, 0.85, 0.25, 0.7, 0.4]
/** Half a dozen loose things that touch one after the other. */
const several = (dice: Dice, n: number, sec: number, one: (i: number) => Wave): Wave => {
  const out = wave(sec + 0.09)
  for (let i = 0; i < n; i++) { const u = i ? dice() ** 1.3 : 0; add(out, one(i), sec * u, i ? (1 - 0.6 * u) * (0.3 + 0.7 * dice()) : 1) }
  return out
}
export const ALP_TREADS: Record<AlpFloor, Tread | null> = {
  earth: { loud: -42, beat: EVEN, make: (d) => add(add(several(d, 13, 0.1, () => pebble(d, 900, 3600)).map((v) => 0.3 * v), ring(push(5, d), [[208, 0.06, 0.6], [340, 0.03, 0.2]], 0.09), 0, 0.7), puff(d, 0.08, 620, 0.7), 0, 0.14) },
  turf: { loud: -47, beat: SWISH, make: (d) => add(add(wave(0.2), puff(d, 0.13 + 0.05 * d(), 1700, 0.6, 0.7), 0, 0.4), ring(push(8, d, 0.3), [[112, 0.07, 0.9], [215, 0.04, 0.4]], 0.1), 0, 1) },
  // Stone under a rind: it does not ring, it says tok.
  flag: { loud: -41, beat: [1, 0.35, 0.6, 0.35, 0.85, 0.35, 0.6, 0.45], make: (d) => add(ring(push(1.7, d, 0.2), off(d, [[388, 0.06, 0.8], [655, 0.045, 0.55], [1210, 0.025, 0.25], ...grain(d, 500, 3600, 7, 0.035, 0.7, 0.4).map(([f, t, g]) => [f, t, 0.3 * g] as Mode)]), 0.09), puff(d, 0.05, 1500, 0.6), 0, 0.08) },
  rock: { loud: -40, beat: EVEN, make: (d) => add(ring(push(1.2, d, 0.3), off(d, [[470, 0.06, 0.8], [860, 0.05, 0.7], [1590, 0.03, 0.3], ...grain(d, 600, 4600, 9, 0.04, 0.7, 0.4).map(([f, t, g]) => [f, t, 0.45 * g] as Mode)]), 0.1), several(d, 4, 0.05, () => pebble(d, 1200, 3800)), 0, 0.12) },
  board: { loud: -36, note: 55, beat: EVEN, make: (d) => add(ring(push(1.9, d, 0.15), off(d, [[98, 0.2, 0.45], [196, 0.26, 0.8], [392, 0.13, 0.5], [770, 0.07, 0.32], [1420, 0.03, 0.12], ...grain(d, 260, 3000, 9, 0.06, 0.8, 0.5).map(([f, t, g]) => [f, t, 0.4 * g] as Mode)]), 0.3), puff(d, 0.02, 1100, 0.8), 0, 0.1) },
  shingle: { loud: -39, beat: [1, 0.7, 0.85, 0.7, 0.95, 0.7, 0.85, 0.8], make: (d) => several(d, 5, 0.075, () => { const f = 560 * 2.6 ** d(); return ring(push(0.9, d, 0.25), off(d, [[f, 0.045, 0.8], [f * 2.31, 0.024, 0.4], [f * 3.9, 0.012, 0.18]]), 0.06) }) },
  moss: null,
  gravel: { loud: -41, beat: [1, 0.6, 0.8, 0.6, 0.92, 0.6, 0.8, 0.7], make: (d) => several(d, 34, 0.13, () => pebble(d, 800, 3900)) },
  washed: { loud: -41, beat: SWISH, make: (d) => { const w = several(d, 16, 0.12, () => pebble(d, 520, 2000)); for (let i = 0; i < 3; i++) { const f = 420 + 700 * d(); let p = 0; add(w, make(0.045, (t) => ((p += (TAU * f * (1 + 14 * t)) / RATE), Math.sin(p) * Math.exp(-t * 75))), 0.1 * d(), 0.5) } return add(w, puff(d, 0.14, 2600, 0.5), 0, 0.1) } },
  snow: { loud: -41, beat: [1, 0, 0.7, 0.3, 0.9, 0, 0.75, 0.4], make: (d) => add(crisp(d, 0.1 + 0.05 * d(), 250 + 110 * d()), ring(push(8, d, 0.4), [[118, 0.05, 0.8], [260, 0.03, 0.4]], 0.07), 0, 0.55) },
  hay: { loud: -45, beat: SWISH, make: (d) => add(several(d, 24, 0.15, () => straw(d)), ring(push(10, d, 0.4), [[95, 0.06, 0.8]], 0.08), 0, 0.5) },
  tin: { loud: -36, note: 55, beat: [1, 0.4, 0.7, 0.45, 0.9, 0.4, 0.75, 0.55], make: (d) => ring(push(2.2, d, 0.2), off(d, [[98, 0.5, 0.7], [196, 0.6, 0.7], [327, 0.4, 0.35], [588, 0.3, 0.25], [1130, 0.2, 0.12], [2350, 0.1, 0.05]]), 0.6) },
  hide: { loud: -48, beat: SWISH, make: (d) => add(ring(push(13, d, 0.2), [[72, 0.12, 0.9], [140, 0.06, 0.4]], 0.16), ends(puff(d, 0.12, 900, 0.6), 0.01, 0.03), 0, 0.12) },
}
