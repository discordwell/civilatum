import { add, cross, FLOATS, mix3, mul, Sink, sub, tube, unit, type Frame, type RGB, type Ring, type V3 } from '../../deadwatch/ending/mesh'
import type { Prop } from '../types'
import { dice as rolled } from './flora/leafage'
import { leaf, stalk } from './places/garden/leaves'
import { ALP } from './stuff'

// The twig that comes up beside the door of whoever is home (homes.ts), and the slice of a branch that hangs on it. Both are copies and not drawn by hand: so the painter gives them bark, rings, veins, and the sun through a leaf.

/** How high a twig is as it is made; and how far to the side its end hangs, towards +x. */
export const TALL = 5
const AWAY = 1.3, TAU = Math.PI * 2
/** Where it is after u of its length: it goes up, leans over, and bends a little at each leaf, to one side and then to the other. */
const along = (u: number, own: number): V3 => [AWAY * u ** 1.8 + 0.022 * Math.sin(u * 21 + own), TALL * Math.sin((u * Math.PI) / 2) * (1 + 0.1 * Math.sin(u * Math.PI)), 0.028 * Math.sin(u * 17 + own * 2) + 0.12 * Math.sin(u * 3 + own)]
/** Its end, from which something may hang. */
export const endOf = (own: number): V3 => along(1, own)

/**
 * A leaf of a birch on its own stalk: so broad at a third of its length, teeth along its rim, its two halves pressed up between the veins. `eaten`: what a caterpillar has left, for each bite where along it (0 to 1), how long and how deep it is, and on which side. Six times the same smooth leaf without a stalk, two and two across from each other, had been bow ties
 * (two art directors, 2027-01-02).
 */
interface Blade { at: V3; turn: number; long: number; out: number; up: number; over: number; roll: number; cup: number; seed: number; c: RGB; eaten?: readonly (readonly [at: number, half: number, deep: number, side: 1 | -1])[] }
function blade(s: Sink, near: 0 | 1 | 2, { at, turn, long, out, up, over, roll, cup, seed, c, eaten = [] }: Blade): void {
  // (It does not sway, for the foot of the leaf does not: the two had come apart.)
  const d: V3 = [Math.cos(turn), 0, Math.sin(turn)], foot = add(add(at, d, out), [0, 1, 0], out * 0.34)
  stalk(s, [at, add(add(at, d, out * 0.55), [0, 1, 0], out * 0.34), foot], (u) => long * (0.022 - 0.008 * u), (u) => mix3([0.4, 0.24, 0.15], [0.46, 0.55, 0.24], u), { round: near ? 3 : 5, bits: near ? 1 : 3 })
  const bitten = (v: number, side: number): number => eaten.reduce((k, [o, half, deep, on]) => (on === side ? k * (1 - deep * Math.max(0, 1 - ((v - o) / half) ** 2) ** 0.5) : k), 1)
  const shape = (v: number, side: number): number => {
    const body = Math.min(1, v / 0.3) ** 0.62 * Math.max(0, 1 - Math.max(0, (v - 0.3) / 0.7) ** 1.35) ** 0.86, tooth = 1 - ((v * 12 + (side < 0 ? 0.5 : 0)) % 1)
    return body * bitten(v, side) * (near === 2 ? 1 : 0.92 + 0.13 * tooth) + 0.01
  }
  leaf(s, { kind: 'jagged', at: foot, turn, long, wide: long * 0.37, up, over, bow: 1.1, shape, tip: 0.02, cup, frill: 0.035 * long, many: 6, roll, aside: 0.14 * long * Math.sin(seed * 3), net: [[4, 36], [2, 18], [2, 5]][near] as [number, number], sway: 0.16, seed,
    // (Where something has been at it the rim is dry and brown, and along its ribs it is paler.)
    c: (u, v) => { const gone = 1 - bitten(v, u < 0 ? -1 : 1), e = 0.86 + 0.2 * v + 0.16 * Math.exp(-((u / 0.1) ** 2)); return mix3(mul(c, e) as RGB, [0.42, 0.29, 0.13], Math.min(1, 1.6 * gone) * Math.max(0, (Math.abs(u) - 0.55) / 0.45)) } })
}

/** Its leaves, from its foot to its end: how far up each sits, how long it is and how long its stalk, in metres. The lowest are old and torn, those at the top have hardly unfolded. */
const LEAVES: readonly { at: number; size: number; out: number; eaten?: Blade['eaten']; lies?: readonly [up: number, over: number] }[] = [
  { at: 0.16, size: 0.62, out: 0.2 },
  { at: 0.27, size: 1.05, out: 0.24, eaten: [[0.5, 0.16, 0.86, 1], [0.74, 0.1, 0.7, 1], [0.66, 0.09, 0.5, -1]] },
  { at: 0.34, size: 0.8, out: 0.24 },
  { at: 0.4, size: 1.3, out: 0.3 },
  { at: 0.48, size: 0.94, out: 0.26 },
  { at: 0.54, size: 0.7, out: 0.2 },
  { at: 0.6, size: 1.16, out: 0.3, eaten: [[0.84, 0.3, 0.97, -1], [0.95, 0.2, 0.97, 1]] },
  { at: 0.67, size: 0.86, out: 0.24 },
  { at: 0.74, size: 1.08, out: 0.26 },
  { at: 0.8, size: 0.98, out: 0.22, lies: [30, -30] },
  { at: 0.89, size: 0.6, out: 0.14 },
  { at: 0.96, size: 0.36, out: 0.07, lies: [58, 20] },
]
/** Its stem (-1), or one of its leaves. */
function piece(s: Sink, own: number, near: 0 | 1 | 2, nth: number): void {
  if (nth < 0) {
    const n = [28, 12, 6][near]!
    tube(s, Array.from({ length: n + 1 }, (_, i): Ring => {
      const u = i / n, o = along(u, own), t = unit(sub(along(Math.min(1, u + 0.02), own), along(Math.max(0, u - 0.02), own))), x = unit(cross(t, [0.3, 0.1, 1])), knot = near ? 0 : 0.014 * Math.max(...LEAVES.map(({ at }) => Math.exp(-(((u - at) / 0.014) ** 2)))), r = 0.082 * (1 - 0.72 * u) + knot
      return { o, x, z: cross(x, t), rx: r, rz: r, c: mix3([0.33, 0.24, 0.18], [0.36, 0.19, 0.12], u) }
    }), { c: [0.34, 0.22, 0.15], stuff: ALP.bark, segs: [9, 6, 4][near]! })
    return
  }
  const { at, size, out, eaten, lies } = LEAVES[nth]!, d = rolled(own * 97 + nth * 13), [a, b, c, e, f, g] = [d() - 0.5, d() - 0.5, d() - 0.5, d(), d(), d()], [up, over] = lies ?? [8 - 34 * e, -58 - 34 * f]
  // (A third of the way round each time and a little more, as they do; and no two hang alike.)
  blade(s, near, { at: along(at, own), turn: own * 2.1 + nth * 2.5 + 0.9 * g, long: size * (1 + 0.24 * a), out, up, over, roll: 1.3 * b, cup: (nth % 3 ? 0.34 : -0.26) + 0.3 * c, seed: own * 31 + nth, eaten, c: mix3([0.25, 0.4, 0.11], [0.44, 0.58, 0.17], Math.min(1, at * 0.9 + 0.35 * c)) })
}
const NETS = [0, 1, 2] as const, made = new Map<string, Sink>()
/** One after the other, and each only once. */
function had(own: number, near: 0 | 1 | 2, nth: number): Sink {
  const key = `${own} ${near} ${nth}`
  let it = made.get(key)
  if (!it) {
    made.set(key, (it = new Sink()))
    piece(it, own, near, nth)
  }
  return it
}
/** Makes the next piece of a twig that is not there yet. All of it at once takes longer than a picture may, and it is wanted in the moment in which he sees his friend home: so somebody begins with it while they are still on their way. */
export function readies(own: number): void {
  for (const near of NETS) for (let nth = -1; nth < LEAVES.length; nth++) if (!made.has(`${own} ${near} ${nth}`)) return void had(own, near, nth)
}
const grows = (own: number, near: 0 | 1 | 2) => (s: Sink): void => {
  for (let nth = -1; nth < LEAVES.length; nth++) {
    const { data, n } = had(own, near, nth)
    s.room(n / FLOATS)
    s.data.set(data.subarray(0, n), s.n)
    s.n += n
  }
}
/** Twig, string and slice are one thing under this number (Prop.one), and he can look at it: beside him it stays, or the slice hangs in the air. */
const ONE = 2
const from = (own: number): Prop => ({ id: `alp.twig.${own}`, lures: true, one: ONE, draw: grows(own, 0), plain: 14, between: { upto: 40, draw: grows(own, 1) }, far: grows(own, 2), seen: 130 })
export const TWIGS: readonly Prop[] = [0, 1, 2].map(from)

/**
 * A slice of a branch, one metre from its middle to its bark, z to whoever looks: bark round it, its rings, and the crack every slice gets that dries in the sun. Nothing is burnt into it any more: with a drawing on it, and hanging at a door, it had been a shop sign (two art directors, 2027-01-02).
 */
export const SLICE: Prop = {
  id: 'alp.slice', seen: 90, lures: true, one: ONE,
  draw(s) {
    const n = 40, thick = 0.17, CRACK = 1.1, edge = (a: number): number => 1 + 0.04 * Math.sin(a * 3 + 1) + 0.025 * Math.sin(a * 7)
    /** The crack: a wedge out of it, from near its heart to its rim. */
    const split = (i: number): number => { const a = (i / n) * (TAU - 0.13) + 0.065; return a + CRACK }
    const at = (i: number, k: number, z: number): V3 => { const a = split(i); return [Math.cos(a) * edge(a) * k + 0.05 * (1 - k) * Math.cos(CRACK), Math.sin(a) * edge(a) * k + 0.05 * (1 - k) * Math.sin(CRACK), z] }
    const WOOD: RGB = [0.68, 0.53, 0.35], HEART: RGB = [0.52, 0.36, 0.22], BARK: RGB = [0.27, 0.2, 0.15]
    for (let i = 0; i < n; i++) {
      const m = split(i + 0.5), out: V3 = [Math.cos(m), Math.sin(m), 0]
      // Its bark stands a little over the wood on both sides.
      s.quad(at(i, 1, -thick * 1.1), at(i, 1, thick * 1.1), at(i + 1, 1, thick * 1.1), at(i + 1, 1, -thick * 1.1), out, BARK, ALP.bark)
      for (const z of [thick, -thick]) {
        const face: V3 = [0, 0, Math.sign(z)]
        s.quad(at(i, 0.9, z), at(i, 1, z * 1.1), at(i + 1, 1, z * 1.1), at(i + 1, 0.9, z), face, BARK, ALP.bark)
        for (const [a, b, c] of [[0, 0.32, HEART], [0.32, 0.9, WOOD]] as const) s.quad(at(i, a, z), at(i, b, z), at(i + 1, b, z), at(i + 1, a, z), face, c, ALP.cut)
      }
    }
    // Into the crack one sees wood as well, and dark.
    for (const i of [0, n]) s.quad(at(i, 0.06, -thick), at(i, 0.98, -thick), at(i, 0.98, thick), at(i, 0.06, thick), [Math.sin(CRACK) * (i ? 1 : -1), -Math.cos(CRACK) * (i ? 1 : -1), 0], [0.3, 0.2, 0.13], ALP.cut)
  },
}
/** What it hangs on: one metre down from its upper end. */
export const STRING: Prop = { id: 'alp.string', seen: 60, lures: true, one: ONE, draw: (s) => tube(s, [0, 0.5, 1].map((u): Ring => ({ o: [0, -u, 0], x: [1, 0, 0], z: [0, 0, 1], rx: 0.024, rz: 0.024 })), { c: [0.5, 0.4, 0.27], stuff: ALP.rope, segs: 6 }) }
/** The twelve numbers of a frame, so many times as large. */
export const sized = ({ o, x, y, z }: Frame, k: number): number[] => [...o, ...mul(x, k), ...mul(y, k), ...mul(z, k)]
