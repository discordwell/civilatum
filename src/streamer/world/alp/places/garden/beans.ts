import { dice, mix3, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { mix, rise } from '../../../land/noise'
import { GOLDEN, leaf, stalk } from './leaves'

// Runner beans: what one storey of a pole is overgrown with, three metres of it. Leaves in threes, on stalks that hold them out into the light, the stem that winds up the pole, red blossoms, and long rough pods.

const GREEN: RGB = [0.3, 0.48, 0.15], LIGHT: RGB = [0.43, 0.6, 0.2], RED: RGB = [0.74, 0.07, 0.035], STEM: RGB = [0.4, 0.5, 0.22]
/** Broad below its middle, its sides round, with a drawn-out tip. */
export const heartShaped = (v: number): number => 2.1 * v ** 0.5 * (1 - v) ** 0.7 * (1 - 0.3 * v ** 6)
export const wherever = (at: V3, turn: number, p: V3): V3 => [at[0] + Math.cos(turn) * p[0] - Math.sin(turn) * p[2], at[1] + p[1], at[2] + Math.sin(turn) * p[0] + Math.cos(turn) * p[2]]

/** Three leaves on a stalk that sets out from `at` towards `turn`. `lit`: how much light comes to where it hangs. */
export function three(s: Sink, near: 0 | 1 | 2, at: V3, turn: number, seed: number, size = 1, lit = 1): void {
  const long = (0.9 + 0.7 * dice(seed)) * size, rise_ = (0.5 + 0.6 * dice(seed + 1)) * size, end = wherever(at, turn, [long, rise_, 0]), c = mix3(GREEN, LIGHT, dice(seed + 2)), hangs = -30 - 38 * dice(seed + 3)
  if (near < 2) stalk(s, [at, wherever(at, turn, [long * 0.55, rise_ * 0.75, 0.05]), end], () => 0.055 * size, STEM, { round: near ? 3 : 5, bits: near ? 1 : 2, sway: (u) => 0.18 * u })
  for (const k of [0, 1, -1]) {
    const own = seed * 3 + k * 1.3, big = size * (k ? 0.88 : 1) * (0.88 + 0.24 * dice(own)), out = k ? 0.12 : 0.42 * size
    leaf(s, {
      kind: 'bean', at: wherever(end, turn, [out, 0.02, k * 0.1]), turn: turn + k * 1.45, long: 2.05 * big, wide: 0.86 * big,
      // It sets out upwards and hangs at its tip, folded along its rib and swung a little to one side, its rim in waves: level and flat it had been a cut-out (an art director: "the stiff leaves", 2027-01-01).
      up: (k ? 10 : 18) + 16 * dice(own + 1), over: hangs - 14, bow: 1.5, shape: heartShaped, tip: 0, cup: 0.06 + 0.38 * dice(own + 2), frill: 0.13, many: 4, aside: 0.5 * big * (dice(own + 4) - 0.5),
      roll: k * 0.3 + 0.3 * (dice(own + 3) - 0.5), net: near === 2 ? [2, 4] : near ? [4, 9] : [6, 15], seed: own, sway: 0.4,
      c: (u, v) => { const e = (0.88 + 0.16 * v + 0.05 * Math.abs(u)) * lit; return [c[0] * e, c[1] * e, c[2] * e] },
    })
  }
}
/** A petal of it: narrow where it sits, and round at its end. */
const round = (v: number): number => 1.12 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * v ** 1.15)) ** 0.6
/** One blossom: a standard bent back, two wings and the keel; it looks towards `turn`. */
function blossom(s: Sink, near: 0 | 1, at: V3, turn: number, seed: number, k: number): void {
  const c = mix3(RED, [0.8, 0.2, 0.09], 0.5 * dice(seed)), net: [number, number] = near ? [2, 3] : [5, 6], r = 0.44 * k
  leaf(s, { kind: 'blossom', at, turn, long: r, wide: r * 0.52, up: 74, over: 118, shape: round, tip: 0.1, cup: -0.5, frill: near ? 0 : 0.03, c: () => c, net, seed, sway: 0.1 })
  for (const q of near ? [0] : [1, -1]) leaf(s, { kind: 'blossom', at, turn: turn + q * 0.35, long: r * 0.86, wide: r * 0.3, up: 4, over: -34, shape: round, tip: 0.1, cup: 0.4, roll: q * 0.9, c: () => mix3(c, [0.86, 0.3, 0.16], 0.35), net, seed: seed + q, sway: 0.1 })
}
/** A stalk full of blossoms, the open ones below and buds at its end. */
export function raceme(s: Sink, near: 0 | 1 | 2, at: V3, turn: number, seed: number, long = 3.2): void {
  const N = [15, 9, 4][near]!, bend = (u: number): V3 => wherever(at, turn, [0.5 + 1.15 * u, long * (u - 0.12 * u * u), 0.12 * Math.sin(u * 4 + seed)])
  if (near < 2) stalk(s, [at, bend(0.15), bend(0.5), bend(1)], (u) => mix(0.07, 0.035, u), STEM, { round: near ? 3 : 5, bits: near ? 1 : 2, sway: (u) => 0.14 * u })
  for (let i = 0; i < N; i++) {
    const u = 0.26 + 0.74 * (i / N), p = bend(u), a = i * GOLDEN * 1.9 + seed, k = near === 2 ? 1.4 : mix(1.15, 0.45, rise(0.45, 1, u))
    blossom(s, near ? 1 : 0, [p[0] + Math.cos(a) * 0.1, p[1], p[2] + Math.sin(a) * 0.1], a, seed + i, near === 1 ? k * 1.3 : k)
  }
}
/** A pod that hangs down from `at`. */
export function pod(s: Sink, near: 0 | 1 | 2, at: V3, turn: number, seed: number): void {
  const long = 2.4 + 1.4 * dice(seed), c: RGB = [0.36, 0.52, 0.17], p = (u: number): V3 => wherever(at, turn, [0.12 + 0.5 * Math.sin(u * 2.2) * 0.5, -long * u, 0])
  stalk(s, [p(0), p(0.12), p(0.4), p(0.7), p(1)], (u) => 0.03 + 0.15 * rise(0.04, 0.16, u) * (1 - 0.75 * rise(0.88, 1, u)), c, { round: near ? 4 : 7, bits: near ? 1 : 3, kind: 'pod', sway: (u) => 0.16 * u })
}
/** One storey: `r` how thick its pole is, `many` leaves, and whether it blooms or bears. x is the side that looks out into the light: most of it grows there. */
export function storey(s: Sink, near: 0 | 1 | 2, seed: number, { r = 0.3, many = 8, blooms = 0, pods = 0, high = 3, open = 4.9 }: { r?: number; many?: number; blooms?: number; pods?: number; high?: number; /** How far round the pole its leaves stand, in radians. */ open?: number } = {}): void {
  const wind = (u: number, q = 0): V3 => { const a = u * 5.2 + seed + q; return [Math.cos(a) * (r + 0.09), u * high, -Math.sin(a) * (r + 0.09)] }
  if (near < 2) for (const q of near ? [0] : [0, 2.6]) stalk(s, [-0.02, 0.14, 0.28, 0.42, 0.56, 0.7, 0.84, 1.02].map((u) => wind(u, q)), () => 0.1, STEM, { round: near ? 3 : 6, bits: near ? 1 : 2 })
  // From afar its leaves hang in two clumps, one to each side, and between them one looks into the dark round the pole: spread evenly they had been confetti (an art director, 2027-01-01).
  if (near === 2) {
    for (let i = 0; i < 7; i++) {
      const own = seed * 5 + i, p = wind((i + 0.9) / 7)
      leaf(s, { kind: 'bean', at: p, turn: i * GOLDEN + seed, long: 1.35, wide: 0.72, up: -4 - 20 * dice(own), over: -84, shape: heartShaped, tip: 0, cup: 0.2, net: [2, 2], seed: own, c: () => [0.1, 0.165, 0.055] })
    }
    for (let i = 0; i < Math.min(many, 7); i++) {
      const own = seed * 11 + i, side = i % 2 ? 1 : -1, p = wind(0.5 + side * 0.25 + 0.3 * (dice(own + 0.3) - 0.5)), deep = dice(own + 0.6)
      three(s, near, [p[0] * 0.8, p[1], p[2] * 0.8], side * open * 0.2 + (dice(own) - 0.5) * open * 0.55, own, 0.92 + 0.3 * dice(seed + i * 7), mix(0.5, 1.06, deep))
    }
  } else for (let i = 0; i < many; i++) {
    const u = (i + 0.3 + 0.4 * dice(seed + i)) / many, a = (dice(seed * 5 + i) - 0.5) * open, p = wind(u)
    three(s, near, [p[0] * 0.8, p[1], p[2] * 0.8], a, seed * 11 + i, 0.86 + 0.34 * dice(seed + i * 7))
  }
  for (let i = 0; i < blooms; i++) raceme(s, near, wind(0.15 + i * 0.4), (dice(seed + i * 3 + 40) - 0.5) * 2.8, seed * 7 + i)
  if (near < 2) for (let i = 0; i < pods; i++) { const a = (dice(seed + i * 3 + 60) - 0.5) * 5, p = wind(0.75 - i * 0.12); pod(s, near, [p[0] + Math.cos(a) * 0.45, p[1], p[2] + Math.sin(a) * 0.45], a, seed * 7 + i) }
}
