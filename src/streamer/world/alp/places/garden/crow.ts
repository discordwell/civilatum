import { ball, dice, mix3, turned, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { mix, rise } from '../../../land/noise'
import type { Prop } from '../../../types'
import { sheet } from '../../grown'
import { ALP } from '../../stuff'
import { leaf, stalk } from './leaves'

// A crow, eight metres from her beak to her tail. In three pieces, for she never holds quite still: the body, whose feet are the origin and which looks along +x; the head, whose origin is where it sits on the neck; and a foot.

const BLACK: RGB = [0.075, 0.075, 0.09], SHEEN: RGB = [0.11, 0.115, 0.15], HORN: RGB = [0.085, 0.08, 0.08]
/** Where her neck ends, and where her legs begin. */
export const NECK: V3 = [1.75, 5.15, 0], HIP: V3 = [0.1, 1.55, 0.62]
/** The skin of her body: how far along, 0 at the tail to 1 at the neck; how high its middle is there, how high and how broad it is. */
const SPINE = [[-2.5, 2.35, 0.32, 0.42], [-1.6, 2.6, 0.95, 1.0], [-0.4, 2.95, 1.4, 1.42], [0.7, 3.5, 1.42, 1.42], [1.4, 4.25, 1.12, 1.12], [1.75, 4.95, 0.86, 0.84], [1.85, 5.35, 0.7, 0.72]] as const
const at = (v: number, a: number, out = 0): V3 => {
  const f = Math.min(0.9999, Math.max(0, v)) * (SPINE.length - 1), i = Math.floor(f), u = f - i, [p, q] = [SPINE[i]!, SPINE[i + 1]!], [x, y, h, w] = [0, 1, 2, 3].map((k) => mix(p[k]!, q[k]!, u)) as [number, number, number, number], lean = Math.atan2(q[1] - p[1], q[0] - p[0])
  const [c, s] = [Math.cos(a), Math.sin(a)]
  return [x - Math.sin(lean) * s * (h + out), y + Math.cos(lean) * s * (h + out), c * (w + out)]
}
/** A feather that lies on her: from its root backwards. */
function feather(s: Sink, o: V3, turn: number, long: number, wide: number, up: number, over: number, roll: number, seed: number, net: [number, number] = [2, 3]): void {
  leaf(s, { kind: 'plume', at: o, turn, long, wide, up, over, roll, shape: (v) => 0.55 + 0.5 * Math.sin(Math.min(1, v * 1.08) * 2.6), tip: 0.3, cup: -0.22, c: () => mix3(BLACK, SHEEN, dice(seed)), net, seed })
}
/** Where her wings begin. */
export const WING: V3 = [0.9, 4.15, 0.95]
/** `air`: without her folded wings, for when she has them open. */
function body(s: Sink, far: boolean, air = false): void {
  sheet(s, (u, v) => at(v, u * Math.PI), { kind: 'plume', net: far ? [10, 7] : [18, 14], round: true, c: BLACK })
  // Shingled with small feathers from the tail up to the neck.
  if (!far) for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const v = 0.16 + j * 0.095, a = -1.4 + ((i + (j % 2) * 0.5) / 8.5) * 5.9, o = at(v, a, 0.02), back = Math.atan2(0, -1); feather(s, o, back + 0.3 * Math.cos(a), 0.92, 0.34, -12 - 34 * (1 - v) * 0.4 - 38 * v, -34 - 30 * v, 0.6 * Math.cos(a), j * 20 + i) }
  // The tail, and the wings laid over it: long pens from the shoulder, one over the other.
  for (let i = 0; i < 7; i++) feather(s, [-2.1, 2.62 + 0.03 * i, (i - 3) * 0.12], Math.PI + (i - 3) * 0.065, 3.1, 0.42, -26, -32, (i - 3) * 0.12, 200 + i, [2, far ? 2 : 5])
  for (const side of [1, -1]) {
    if (!air) for (let i = 0; i < 9; i++) { const u = i / 8; feather(s, [mix(1.0, -0.4, u), mix(4.35, 2.9, u), side * mix(1.18, 1.42, u)], Math.PI + side * mix(0.1, 0.17, u), mix(4.2, 3.4, u), 0.46, mix(-33, -22, u), mix(-37, -30, u), side * mix(1.05, 1.35, u), 300 + i + side * 20, [2, far ? 2 : 6]) }
    for (let j = 0; j < (air ? 0 : far ? 1 : 3); j++) for (let i = 0; i < 6; i++) { const u = (i + (j % 2) * 0.5) / 6; feather(s, [mix(1.25, -0.6, u) - j * 0.15, mix(4.75, 3.35, u) - j * 0.42, side * (1.2 + 0.2 * j)], Math.PI + side * 0.12, far ? 2.4 : 1.6, far ? 0.8 : 0.42, -34, -40, side * (0.7 + 0.28 * j), 400 + j * 10 + i, [2, far ? 1 : 4]) }
    // Her breeches.
    if (!far) for (let i = 0; i < 7; i++) feather(s, [HIP[0] + 0.5 * Math.cos(i), HIP[1] + 1, side * HIP[2] + 0.35 * Math.sin(i)], i * 0.9, 1.1, 0.3, -70, -88, 0, 500 + i)
  }
}
/** A wing, open: seven metres from her shoulder, the origin, along +z; its feathers point back. */
function wing(s: Sink, far: boolean): void {
  stalk(s, [[0, 0, -0.2], [0.35, 0.12, 1.4], [0.25, 0.1, 2.7], [-0.1, 0.02, 4.1]], (u) => mix(0.5, 0.14, u), BLACK, { round: far ? 5 : 9, bits: far ? 1 : 3, kind: 'plume', blunt: true })
  for (let i = 0; i < 9; i++) { const u = i / 8; feather(s, [-0.1, -0.05 - 0.02 * i, 0.1 + 3.1 * u], Math.PI + 0.1 - 0.22 * u, mix(2.9, 3.1, u), 0.46, -3, -9, 0.12, 700 + i, [2, far ? 2 : 5]) }
  for (let i = 0; i < 10; i++) { const u = i / 9; feather(s, [-0.05 + 0.08 * u, 0.02 + 0.015 * i, 3.2 + 0.9 * u], mix(2.9, 1.72, u), mix(3.3, 3.7, Math.sin(u * 2.6)), 0.36, 2, 9, 0.1, 720 + i, [2, far ? 2 : 6]) }
  if (!far) for (let j = 0; j < 2; j++) for (let i = 0; i < 11; i++) { const u = i / 10; feather(s, [0.22 - 0.34 * j, 0.2 - 0.1 * j, 0.2 + 3.7 * u], Math.PI - 0.5 * u ** 3, 1.25, 0.34, 4, -12, 0, 740 + j * 20 + i, [2, 3]) }
}
/** Her head looks along +x; an eye on each side. `caws`: with her beak open. */
function head(s: Sink, far: boolean, caws = false): void {
  sheet(s, (u, v) => { const a = u * Math.PI, q = Math.PI * v, r = Math.sin(q); return [0.28 - 1.12 * Math.cos(q) * (Math.cos(q) < 0 ? 1.05 : 0.95), 0.5 + Math.sin(a) * r * 0.86 + 0.06, Math.cos(a) * r * 0.78] }, { kind: 'plume', net: far ? [10, 6] : [20, 14], round: true, c: BLACK, as: (u) => [u, 0.5] })
  // The beak: two halves, strong and bent, with bristles over its root.
  for (const [low, k] of [[0, 1], [1, 0.78]] as const) stalk(s, low ? (caws ? [[0.85, 0.24, 0], [1.4, -0.06, 0], [1.9, -0.36, 0], [2.18, -0.5, 0]] : [[0.9, 0.3, 0], [1.5, 0.22, 0], [2.1, 0.16, 0], [2.45, 0.17, 0]]) : [[0.85, 0.62, 0], [1.45, 0.62, 0], [2.15, 0.46, 0], [2.62, 0.18, 0]], (u) => k * mix(0.34, 0.035, u ** 1.15), HORN, { round: far ? 6 : 12, bits: far ? 1 : 3, kind: 'pod' })
  if (!far) for (let i = 0; i < 26; i++) { const a = -0.3 + (i / 25) * 3.74, j = i % 2; leaf(s, { kind: 'plume', at: [0.98 - 0.1 * j, 0.52 + Math.sin(a) * 0.4, Math.cos(a) * 0.4], turn: 0, long: 0.7, wide: 0.05, up: 22 * Math.sin(a) - 6, over: -14, shape: (v) => 1 - v, tip: 0, c: () => BLACK, net: [2, 2], seed: i }) }
  if (!far) for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) { const a = -0.6 + (i / 8) * 4.34 + j * 0.2, x = 0.75 - j * 0.42, r = Math.sqrt(Math.max(0.05, 1 - ((x - 0.28) / 1.12) ** 2)); if (Math.abs(x - 0.6) < 0.35 && Math.abs(Math.sin(a) * 0.86 * r - 0.12) < 0.26) continue; feather(s, [x, 0.56 + Math.sin(a) * r * 0.87, Math.cos(a) * r * 0.79], Math.PI, 0.5, 0.2, (4 - 34 * Math.max(0, (0.7 - x) / 1.4)) * Math.sin(a), (-26 - 44 * Math.max(0, (0.7 - x) / 1.4)) * Math.sin(a), Math.PI / 2 - a, 600 + j * 10 + i, [2, 3]) }
  for (const side of [1, -1]) { ball(s, turned([0.66, 0.7, side * 0.67], 0), [0.2, 0.2, 0.13], [0.09, 0.055, 0.035], ALP.eye, far ? 6 : 14); if (!far) stalk(s, Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * Math.PI * 2; return [0.66 + 0.215 * Math.cos(a), 0.7 + 0.215 * Math.sin(a), side * 0.71] }), () => 0.026, [0.1, 0.1, 0.11], { round: 4 }) }
}
function foot(s: Sink, far: boolean): void {
  stalk(s, [[0.1, 1.7, 0], [-0.16, 0.95, 0], [0.02, 0.14, 0]], (u) => 0.15 - 0.03 * u, HORN, { round: far ? 5 : 9, bits: far ? 1 : 3, kind: 'root' })
  // Three toes in front and one behind, bent round what she stands on.
  for (const [a, l] of [[0.42, 0.95], [0, 1.1], [-0.42, 0.95], [Math.PI, 0.85]] as const) stalk(s, [[0, 0.16, 0], [Math.cos(a) * l * 0.55, 0.2, Math.sin(a) * l * 0.55], [Math.cos(a) * l, 0.02, Math.sin(a) * l], [Math.cos(a) * (l + 0.2), -0.26, Math.sin(a) * (l + 0.2)]], (u) => mix(0.13, 0.03, rise(0.5, 1, u)), HORN, { round: far ? 4 : 7, bits: far ? 1 : 2, kind: 'root' })
}
const piece = (id: string, draw: (s: Sink, far: boolean) => void): Prop => ({ id: `garden.crow ${id}`, draw: (s) => draw(s, false), far: (s) => draw(s, true), plain: 42, seen: 420 })
export const CROWS = { body: piece('body', body), air: piece('air', (s, far) => body(s, far, true)), head: piece('head', head), caws: piece('caws', (s, far) => head(s, far, true)), foot: piece('foot', foot), wing: piece('wing', wing) } as const
