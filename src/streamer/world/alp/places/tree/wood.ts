import { cross, type Ring } from '../../../../deadwatch/ending/mesh'
import { hills } from '../../../land/noise'
import type { RGB } from '../../../types'
import { WOOD, type Crown } from '../../flora/leaves'
import { STIFF, type Grown } from './grow'
import { add, clamp, dot, sub, unit, type V3 } from './plan'
import type { Skin } from './skin'
import { mixed, paint } from './trunk'

// All the wood of the tree as one net of corners for its painter (draw/alp/crown.ts): the trunk (trunk.ts), the limbs, the honeysuckle, and at last the twigs, which move with their leaves. The same numbers are what he bumps into and rolls on (`shell`).

type Land = (x: number, z: number) => number
/** A line round which bark lies: its points, and what is so at each of them. */
export interface Round { at: V3; r: number; /** How old its bark is, 0 to 1. */ age?: number; limp?: number; gives?: number }
export interface Bark { /** Corners round it. */ sides: number; /** How far its skin lies in or out there, as a part of how thick it is. */ wave?(a: number, i: number): number; paint?(at: V3, n: V3, i: number, a: number): RGB }

/** Rings along points, turned with them, for `tube` of the drawing tools. */
export function rings(points: readonly V3[], r: readonly number[], first: V3 = [0.3, 0.2, 1]): Ring[] {
  let x = first
  return points.map((o, i) => {
    const t = unit(sub(points[Math.min(i + 1, points.length - 1)]!, points[Math.max(i - 1, 0)]!))
    x = unit(add(x, t, -dot(x, t)))
    return { o, x, z: cross(x, t), rx: r[i]!, rz: r[i]! }
  })
}

/** What is put down in portions nobody knows beforehand. */
class Pile<T extends Float32Array | Uint32Array> {
  n = 0
  constructor(public all: T) {}
  room(more: number): void {
    if (this.n + more <= this.all.length) return
    const was = this.all
    this.all = new (was.constructor as new (n: number) => T)(Math.max(was.length * 2, this.n + more))
    this.all.set(was.subarray(0, this.n))
  }
  put(...some: readonly number[]): void {
    this.room(some.length)
    for (let i = 0; i < some.length; i++) this.all[this.n++] = some[i]!
  }
  now(): T { return this.all.slice(0, this.n) as T }
}
export class Net {
  /** WOOD numbers for each corner, and three corners for each triangle. */
  readonly corners = new Pile(new Float32Array(1 << 16))
  readonly order = new Pile(new Uint32Array(1 << 16))
  /** How many corners there are. */
  get many(): number { return this.corners.n / WOOD }
  corner(at: V3, n: V3, c: RGB, age: number, limp = 0, gives = 0): number {
    const { corners } = this
    corners.room(WOOD)
    const d = corners.all, i = corners.n
    d[i] = at[0]; d[i + 1] = at[1]; d[i + 2] = at[2]
    d[i + 3] = n[0]; d[i + 4] = n[1]; d[i + 5] = n[2]
    d[i + 6] = c[0]; d[i + 7] = c[1]; d[i + 8] = c[2]
    d[i + 9] = age; d[i + 10] = limp; d[i + 11] = gives
    corners.n = i + WOOD
    return i / WOOD
  }
  /** A skin round a line. It is open at both ends. */
  tube(line: readonly Round[], { sides, wave, paint: of }: Bark, first: V3 = [0.3, 0.2, 1]): void {
    let x = first
    line.forEach(({ at, r, age = 1, limp, gives }, i) => {
      const p = line[Math.max(i - 1, 0)]!, q = line[Math.min(i + 1, line.length - 1)]!, t = unit(sub(q.at, p.at)), slope = (q.r - p.r) / (Math.hypot(...sub(q.at, p.at)) || 1)
      x = unit(add(x, t, -dot(x, t)))
      const z = cross(x, t), base = this.many
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), out: V3 = [x[0] * c + z[0] * s, x[1] * c + z[1] * s, x[2] * c + z[2] * s]
        // Which way it looks where it goes in and out, from what lies beside it.
        const w = wave?.(a, i) ?? 0, turn = wave ? (wave(a + 0.1, i) - wave(a - 0.1, i)) / 0.2 : 0
        const n = unit([0, 1, 2].map((m) => out[m]! - t[m]! * slope - (z[m]! * c - x[m]! * s) * turn) as unknown as V3), o = add(at, out, r * (1 + w))
        this.corner(o, n, of?.(o, n, i, a) ?? TWIGS, age, limp, gives)
        if (!i) continue
        const j = (k + 1) % sides
        this.order.put(base - sides + k, base - sides + j, base + j, base - sides + k, base + j, base + k)
      }
    })
  }
  /** A way along the top of something `r` thick, worn bare by feet: `half` how wide it is to each side at each point. Most worn in its middle, and by and by it is bark again: with one colour from edge to edge it had been a strip with its bark off, laid on a root (two art directors, 2027-01-02). */
  strip(points: readonly V3[], { r, half, bare, edge, gives = () => 0 }: { r(i: number): number; half(i: number): number; bare(i: number): RGB; edge(at: V3, n: V3): RGB; gives?(i: number): number }): void {
    points.forEach((p, i) => {
      const t = unit(sub(points[Math.min(i + 1, points.length - 1)]!, points[Math.max(i - 1, 0)]!)), side = unit(cross(t, [0, 1, 0])), up = cross(side, t), base = this.many, thick = r(i)
      for (const k of [-1, -0.5, 0, 0.5, 1]) {
        // To each side it is as wide as it likes there.
        const ends = Math.min(1, (Math.min(i, points.length - 1 - i) + 0.15) / 3.5), w = half(i) * ends * (Math.abs(k) === 1 ? 1 + 0.45 * hills(i * 0.9, k * 7 + points.length, 3) : 1) * k, down = thick - Math.sqrt(Math.max(0, thick * thick - w * w)), out = unit(add(up, side, w / thick)), at = add(add(p, side, w), up, -down + (Math.abs(k) === 1 ? -0.17 : (k ? 0.03 : -0.01) - 0.1 * (1 - ends)))
        this.corner(at, out, mixed(bare(i), edge(at, out), k ? (Math.abs(k) === 1 ? 1 : 0.45) : 0.12), k ? (Math.abs(k) === 1 ? 0.8 : 1.12) : 1.24, 0, gives(i))
      }
      if (i) for (let q = 0; q < 4; q++) this.order.put(base - 5 + q, base - 5 + q + 1, base + q + 1, base - 5 + q, base + q + 1, base + q)
    })
  }
  skin({ at, n, order, look, age }: Skin & { look: Float32Array; age: Float32Array }): void {
    const base = this.many, { corners, order: all } = this
    corners.room(n * WOOD)
    for (let i = 0; i < n; i++, corners.n += WOOD) {
      corners.all.set(at.subarray(i * 3, i * 3 + 3), corners.n)
      corners.all.set(look.subarray(i * 6, i * 6 + 6), corners.n + 3)
      corners.all[corners.n + 9] = age[i]!
    }
    all.room(order.length)
    for (const k of order) all.all[all.n++] = base + k
  }
}
const TWIGS: RGB = [0.4, 0.345, 0.29]

/** The branches that stand still: how thick each is, says how many corners. */
export function* limbs(net: Net, { nodes, chains }: Grown, land: Land): Generator<void> {
  for (const [nth, c] of chains.entries()) {
    if (nth % 30 === 29) yield
    const n = c.findIndex((i, k) => k > 0 && nodes[i]!.r <= STIFF), stiff = n < 0 ? c : c.slice(0, n + 1)
    if (stiff.length < 2 || (n === 1 && nodes[stiff[0]!]!.r < STIFF)) continue
    const line = stiff.map((i, k): Round => ({ at: nodes[i]!.at, r: k ? nodes[i]!.r : Math.min(nodes[i]!.r, nodes[stiff[1]!]!.r * 1.3), age: clamp((nodes[i]!.r - 0.15) / 0.75) * 0.75 + 0.2, gives: nodes[i]!.gives })), seed = nodes[stiff[0]!]!.at[0]
    const r = line[1]!.r
    net.tube(line, { sides: r > 1 ? 16 : r > 0.5 ? 11 : 7, wave: (a, i) => 0.07 * Math.sin(a * 2 + seed + i * 0.21) + 0.06 * Math.sin(a * 3 - i * 0.37 + seed * 2) + 0.05 * hills(i * 0.9, seed + a, 5), paint: (at, m) => paint(at[0], at[1], at[2], m, 1, land(at[0], at[2])) })
  }
}

/** The net of the twigs. */
export function* twigs(net: Net, { nodes, chains }: Grown): Generator<void> {
  for (const [nth, c] of chains.entries()) {
    if (nth % 100 === 99) yield
    const from = c.findIndex((i, k) => (k + 1 < c.length ? nodes[c[k + 1]!]! : nodes[i]!).r <= STIFF)
    if (from < 0 || from > c.length - 2) continue
    const own = c.slice(from), next = nodes[own[1]!]!.r
    net.tube(own.map((i, k) => { const n = nodes[i]!; return { at: n.at, r: k ? n.r : Math.min(n.r, next * 1.2), age: clamp((n.r - 0.08) / 0.8) * 0.75, limp: n.limp, gives: n.gives } }), { sides: next > 0.12 ? 5 : 3 })
  }
}

export const woodOf = (net: Net, stiff: number): Crown['wood'] => ({ corners: net.corners.now(), order: net.order.now(), stiff })
