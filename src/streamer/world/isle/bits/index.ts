import { hex, turned } from '../../../deadwatch/ending/mesh'
import { puff } from '../../../roll/props/kit'
import { say } from '../../ride/moments'
import { toFrame } from '../../ride/turns'
import { PLATE, TOP } from '../../places/plate/ground'
import { frameOf, rests, smalls } from '../../things/small'
import type { Actor, Loose, LooseKind, Shot, Sink, Site, State, V3, World } from '../../types'
import { STUDS, STUFF } from '../../types'
import { byHim } from '../first/feet'
import { BITS, THIN, type BitKind, type BitName } from './kinds'
import { drawPops, floats, type Pop } from './pops'

// Small answers: what lies about beside every road, at its true size, and does something when he runs into it. Nobody says so, and nobody counts.
//
//   bit(site, 'die', x, z, { yaw })            one of them, on the ground there
//   heap(site, x, z, [['coin', 0, 0], ...])     a few, with a story
//   kinds.ts   what each does, and what else the third time          where.ts   where on the island they lie

export interface Bits {
  /** How often each has been hit, by its number in World.loose, and the tick of the last time. */
  hits: Record<number, [n: number, tick: number]>
  pops: Pop[]
  /** What is heard a little later; dice that have not come to rest; and hops still to come. */
  later: { tick: number; kind: string; at: V3; power: number; what?: string }[]
  rolls: { i: number; tick: number; n: number }[]
  hops: { i: number; tick: number; up: number }[]
  bees: { tick: number; at: V3 } | null
  /** The clips that were hit one after the other: how many, and when the last one. */
  row?: { n: number; tick: number } | null
}
/** Ticks after which the same one counts as hit again; ticks the bees are after him. */
const AGAIN = 50, BEES = 60 * 7
/** Metres a second at which something slides on to a stud; and what is longer than that, from its middle, always finds two. */
const SLIDES = 0.9, LONG = STUDS.apart * 0.75
const numbers = new WeakMap<World, Map<number, BitKind>>()
const known = new Map(Object.values(BITS).map((b) => [b.kind.id, b as BitKind]))
function bitsOf(w: World): Map<number, BitKind> {
  let all = numbers.get(w)
  if (!all) numbers.set(w, all = new Map(w.loose.flatMap(({ kind }, i) => (known.has(kind.id) ? [[i, known.get(kind.id)!] as const] : []))))
  return all
}
/** Which side of a die is up (things/small/drawer.ts): x is the one, y the five, z the three, and opposite ones make seven. */
function upOf(s: State, i: number): number {
  const l = s.loose.find((o) => o.i === i)
  if (!l) return 6
  const f = toFrame(l.q, [0, 0, 0]), y = [f.x[1], f.y[1], f.z[1]], k = y.reduce((m, v, j) => (Math.abs(v) > Math.abs(y[m]!) ? j : m), 0)
  return ([[1, 6], [5, 2], [3, 4]] as const)[k]![y[k]! > 0 ? 0 : 1]
}

/** Between the studs of the toy plate there is nothing to lie on. What is coming to rest there with its middle over a gap slides on to the nearest stud: true while it does. */
function ontoStud(l: Loose, { half }: LooseKind): boolean {
  const [x, y, z] = l.at
  if (x < PLATE.x0 || x > PLATE.x1 || z < PLATE.z0 || z > PLATE.z1 || y > TOP + Math.hypot(...half) + 0.05 || Math.max(half[0], half[2]) > LONG || Math.hypot(...l.v) > SLIDES) return false
  const { apart, r } = STUDS, dx = (Math.floor(x / apart) + 0.5) * apart - x, dz = (Math.floor(z / apart) + 0.5) * apart - z, far = Math.hypot(dx, dz)
  if (far < r * 0.7) return false
  l.v = [(dx / far) * SLIDES, l.v[1], (dz / far) * SLIDES]
  return true
}

export const bits: Actor<Bits> = {
  id: 'bits', at: [0, 0, 0], wakes: 1e5, seen: 1e5, sudden: true,
  begin: () => ({ hits: {}, pops: [], later: [], rolls: [], hops: [], bees: null, row: null }),
  step(b, s, w) {
    const mine = bitsOf(w)
    for (const l of s.loose) {
      const kind = l.held ? undefined : mine.get(l.i), last = b.hits[l.i]
      if (!kind) continue
      if (last && l.quiet < 6 && ontoStud(l, kind.kind)) last[1] = Math.max(last[1], s.tick - AGAIN + 12)
      if (l.quiet) continue
      const fast = Math.hypot(...l.v)
      if (last && s.tick - last[1] < AGAIN) {
        if (fast > 0.5) last[1] = Math.max(last[1], s.tick - AGAIN + 12)
        continue
      }
      const n = (last?.[0] ?? 0) + 1
      b.hits[l.i] = [n, s.tick]
      kind.answers({ b, l, s, w, n })
    }
    for (const e of b.later) if (e.tick === s.tick) say(s, e.kind, 1, e.at, e.power, e.what)
    b.later = b.later.filter((e) => e.tick > s.tick)
    for (const h of b.hops) if (h.tick === s.tick) {
      const l = s.loose.find((o) => o.i === h.i)
      if (l) Object.assign(l, { v: [l.v[0] + Math.sin(s.tick) * 2, h.up, l.v[2] + Math.cos(s.tick) * 2], w: [6, 3, -8], quiet: 0 }), say(s, 'tk', 1, l.at, 0.7)
    }
    b.hops = b.hops.filter((h) => h.tick > s.tick)
    b.rolls = b.rolls.filter((d) => {
      const l = s.loose.find((o) => o.i === d.i)
      if (l && l.quiet < 5 && s.tick - d.tick < 240) return true
      const n = upOf(s, d.i), at = l?.at ?? w.loose[d.i]!.at
      floats(b, s, at, { what: 'word', text: String(n) })
      floats(b, s, at, { what: 'crumbs', n })
      for (let k = 0; k < n; k++) b.later.push({ tick: s.tick + 1 + k * 5, kind: 'tk', at, power: 0.8 })
      say(s, n === 6 ? 'yay' : 'ding', 2, at, 0.7)
      return false
    })
    if (b.pops.length) b.pops = b.pops.filter((p) => s.tick - p.tick < p.long)
    if (b.bees) {
      const { tick } = b.bees, t = s.tick - tick
      if (t % 40 === 0) say(s, 'buzz', 1, b.bees.at, 0.6)
      const to = byHim(s, -0.4, 0.5, 3.1), u = t < 40 ? 0.03 : 0.075
      b.bees.at = [0, 1, 2].map((k) => b.bees!.at[k]! + (to[k]! - b.bees!.at[k]!) * u) as unknown as V3
      if (t > BEES) b.bees = null
    }
  },
  draw(b, sink: Sink, s: State, shot: Shot) {
    drawPops(b, sink, s, shot)
    if (b.bees) for (let i = 0; i < 3; i++) bee(sink, b.bees.at, s.tick / 60 + i * 2.1, i, Math.min(1, (BEES - s.tick + b.bees.tick) / 40))
  },
}
const gold = hex(0xffc22e), dark = hex(0x2b2024), wing = hex(0xf4f8ff)
/** As large as his nose, and very busy. */
function bee(s: Sink, o: V3, t: number, i: number, k: number): void {
  const a = t * (3.1 + i * 0.7), at: V3 = [o[0] + Math.cos(a) * (0.9 + 0.3 * i), o[1] + 0.4 * Math.sin(t * 5 + i) + i * 0.25, o[2] + Math.sin(a) * (0.9 + 0.3 * i)]
  const f = turned(at, -a - Math.PI / 2), g = (x: number, y: number, z: number) => ({ ...f, o: [f.o[0] + f.x[0] * x + f.y[0] * y + f.z[0] * z, f.o[1] + f.y[1] * y, f.o[2] + f.x[2] * x + f.z[2] * z] as V3 })
  puff(s, f, [0.15 * k, 0.11 * k, 0.11 * k], gold, 10, STUFF.fur)
  for (const x of [-0.05, 0.05]) puff(s, g(x * k, 0, 0), [0.022 * k, 0.116 * k, 0.116 * k], dark, 9)
  puff(s, g(0.15 * k, 0, 0), [0.07 * k, 0.07 * k, 0.07 * k], dark, 8)
  const flap = Math.sin(t * 90 + i) * 0.05
  for (const side of [-1, 1]) puff(s, g(-0.01, (0.12 + flap) * k, side * 0.1 * k), [0.06 * k, 0.012, 0.11 * k], wing, 7, STUFF.glass)
}

export interface Lies { yaw?: number; /** The height of the toy plate, if it lies on that. */ plate?: number }
/** It touches what it lies on: along the slope of the land, where the grass keeps away from it, or on the studs near there that hold it (things/small/lying.ts). */
export function bit(site: Site, name: BitName, x: number, z: number, { yaw = (x * 7 + z * 3) % 6.28, plate }: Lies = {}): void {
  const { kind } = BITS[name], lie = rests(site, smalls[name]!, x, z, yaw, plate), f = frameOf(lie), up = Math.max(kind.half[1], THIN)
  site.loose(kind, f.o[0] + f.y[0] * up, f.o[2] + f.y[2] * up, { ...lie[2], y: f.o[1] + f.y[1] * up })
}
export type Lying = readonly [name: BitName, dx: number, dz: number, yaw?: number]
export const heap = (site: Site, x: number, z: number, all: readonly Lying[], plate?: number): void => all.forEach(([name, dx, dz, yaw]) => bit(site, name, x + dx, z + dz, { yaw, plate }))
