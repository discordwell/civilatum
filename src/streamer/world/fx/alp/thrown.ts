import { add, cross, dot, mul, unit } from '../../../deadwatch/ending/mesh'
import type { RGB, V3 } from '../../types'

// What is in the air on the alp because of him. Of each thing only its beginning is written down, once: where, how fast, at which tick, how long it goes, and a number of its own. Where it is from then on the painter works out from the
// tick alone (draw/alp/spray.ts), so a hundred drops cost nothing after the tick they left in, and a film shows the same ones again.

/** How fast whatever falls gets faster, as the brook does (draw/alp/water.ts). */
export const G = 14.5

/** A row of things that begins anew when it is full: the newest takes the place of the oldest. */
export class Row {
  readonly data: Float32Array
  /** So many there have ever been. */
  n = 0
  /** The tick from which on nothing of it is there any more. */
  till = -1
  /** So many times it has been emptied: who sends it to the card begins anew then. */
  turns = 0
  constructor(readonly each: number, readonly most: number) { this.data = new Float32Array(each * most) }
  put(till: number, ...v: readonly number[]): void {
    this.data.set(v, (this.n++ % this.most) * this.each)
    if (till > this.till) this.till = till
  }
  clear(): void { [this.n, this.till, this.turns] = [0, -1, this.turns + 1] }
}

/** A drop is round and clear; a thread is water that has just torn off and draws together into beads; a spark glows; dew only glints; gold is melted cheese. */
export const DROP = { gold: -1, bead: 0, thread: 1, spark: 2, dew: 3 } as const
/** Dust, spray that hangs, snow that glitters, pollen; and the old dust of a cellar, which one sees only in the sun. */
export const SOFT = { dust: 0, mist: 1, powder: 2, pollen: 3, old: 4 } as const
/** What falls and lies there: a grain of the ground, a clot of wet earth, a crumb of cheese, one of snow; a blade of grass, a stalk of straw, a petal. */
export const BIT = { grain: 0, clot: 1, crumb: 2, snow: 3, blade: 4, straw: 5, petal: 6 } as const
/** What lies flat: wet on the ground, the ring a drop makes on water, and cheese that has run. */
export const MARK = { wet: 0, ring: 1, melt: 2 } as const

/** Grains of the snow that has come off his wheel (sheds.ts): so many numbers each, and so many at once. */
export const LUMP = { each: 12, most: 40 } as const
/** And a piece of it that holds together: as it lay on the wheel (`row`: hero/snowed.ts, Shed), in which tick it came off, and the frame of the wheel then. How that went on and turned about its axle, in radians a second; how the piece flies, until it is down after so many seconds, and how it
 * lies there. `mid`: its middle, in the wheel's own numbers; `from`, `to`: from where to where round that. */
export interface Chunk { tick: number; row: Float32Array; from: number; to: number; hub: V3; x: V3; y: V3; z: V3; rolls: V3; spin: number; mid: V3; v: V3; down: number; turns: number; rests: V3; lives: number }
/** So many of them lie about at most. Seconds until one is all the way off the wheel; before it is down it turns to how it will lie for so long; and so long it takes to melt away at the end. */
export const CHUNKS = 6, OFF = 0.3
const TIPS = 0.28, MELTS = 3
const turned = (v: V3, axis: V3, a: number): V3 => { const c = Math.cos(a), n = Math.sin(a), k = dot(axis, v) * (1 - c), w = cross(axis, v); return [v[0] * c + w[0] * n + axis[0] * k, v[1] * c + w[1] * n + axis[1] * k, v[2] * c + w[2] * n + axis[2] * k] }
const easy = (u: number): number => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t) }
/** The frame of the wheel it was part of, as that stands for the piece at this tick, for the card; and how much of it is left, 0 to 1. Null: there is none yet, or none any more. */
export function chunkAt(c: Chunk, tick: number, out = new Float32Array(16)): { frame: Float32Array; left: number } | null {
  const t = (tick - c.tick) / 60
  if (t < 0 || t > c.lives) return null
  const fly = Math.min(t, c.down), way = mul(c.z, -1), u = easy(t / OFF)
  // While it breaks off it goes along with the wheel less and less, and flies more and more.
  const a = c.spin * Math.min(t, OFF) * (1 - 0.5 * u) + c.turns * Math.max(0, fly - OFF * 0.5), start = add(c.hub, add(add(mul(c.x, c.mid[0]), c.y, c.mid[1]), c.z, c.mid[2]))
  let [x, y, z] = [c.x, c.y, c.z].map((v) => turned(v, way, a)) as [V3, V3, V3]
  const on = add(add(c.hub, c.rolls, t), add(mul(turned(c.x, way, c.spin * t), c.mid[0]), turned(c.y, way, c.spin * t), c.mid[1]))
  const free = add(add(start, c.v, fly), [0, 1, 0], -0.5 * G * fly * fly), slid = Math.max(0, t - c.down)
  const p = add([0, 1, 2].map((k) => on[k]! + (free[k]! - on[k]!) * u) as unknown as V3, [c.v[0], 0, c.v[2]], 0.1 * (1 - Math.exp(-7 * slid)))
  // It comes to lie on its broad side: on the one or on the other, whichever is nearer.
  const tips = easy((t - c.down + TIPS) / (TIPS + 0.1)), long = Math.hypot(c.mid[0], c.mid[1]) || 1, n = add(mul(x, c.mid[0] / long), y, c.mid[1] / long), to = mul(c.rests, dot(n, c.rests) < 0 ? -1 : 1), axis = cross(n, to), s = Math.hypot(...axis)
  if (tips && s > 1e-4) { const by = Math.atan2(s, dot(n, to)) * tips, w = unit(axis); [x, y, z] = [x, y, z].map((v) => turned(v, w, by)) as [V3, V3, V3] }
  const o = add(add(add(p, x, -c.mid[0]), y, -c.mid[1]), z, -c.mid[2])
  out.set([...x, 0, ...y, 0, ...z, 0, ...o, 1])
  return { frame: out, left: easy((c.lives - t) / MELTS) }
}

interface Stands { at: V3; out: V3; along: V3; much: number; feet: number }
export interface Thrown {
  drops: Row
  /** Water that stands up as a skin: its feet one after the other, to his left, to his right, and round wherever somebody has gone in. */
  skins: readonly [Row, Row, Row]
  links: [number, number, number]
  /** To each side of him the last foot of a skin that has not come to its end, and how many it has. */
  stands: [Stands | null, Stands | null]
  softs: Row
  bits: Row
  marks: Row
  lumps: Row
  /** Newest last. */
  chunks: Chunk[]
}
export const thrown = (): Thrown => ({ drops: new Row(12, 2048), skins: [new Row(12, 128), new Row(12, 128), new Row(12, 256)], links: [0, 0, 0], stands: [null, null], softs: new Row(16, 256), bits: new Row(16, 384), marks: new Row(16, 384), lumps: new Row(LUMP.each, LUMP.most), chunks: [] })

/** Seconds something flies that leaves from `up` metres over where it comes down, `vy` metres a second upwards. */
export const falls = (up: number, vy: number): number => (vy + Math.sqrt(Math.max(vy * vy + 2 * G * Math.max(up, 0), 0))) / G

/** `late`: seconds until one sees it, for the skin it comes out of has to tear first. */
export function drop(t: Pick<Thrown, 'drops'>, tick: number, at: V3, v: V3, lives: number, size: number, own: number, kind: number = DROP.bead, late = 0): void {
  if (lives > late) t.drops.put(tick + lives * 60, at[0], at[1], at[2], tick, v[0], v[1], v[2], lives, size, late, kind, own)
}
/** Seconds after which nothing is left of a skin. */
export const STANDS = 0.78
/** One foot of a skin: how fast its rim goes out of there, and how fast all of it goes along. `goesOn`: it hangs together with the one before. */
export function foot(t: Thrown, lane: 0 | 1 | 2, tick: number, at: V3, out: V3, along: V3, much: number, goesOn: boolean): void {
  t.links[lane] += goesOn ? 1 : 2
  t.skins[lane].put(tick + STANDS * 60, at[0], at[1], at[2], tick, out[0], out[1], out[2], much, along[0], along[1], along[2], t.links[lane])
}
/** `grows`: metres a second at first. */
export function soft(t: Thrown, tick: number, at: V3, v: V3, lives: number, size: number, grows: number, thick: number, tint: RGB, own: number, kind: number = SOFT.dust): void {
  t.softs.put(tick + lives * 60, at[0], at[1], at[2], tick, v[0], v[1], v[2], lives, size, grows, thick, own, tint[0], tint[1], tint[2], kind)
}
/** `lands`: seconds until it is down for the first time; `lives`: until it is gone. */
export function bit(t: Thrown, tick: number, at: V3, v: V3, lands: number, lives: number, size: number, tint: RGB, own: number, kind: number = BIT.grain): void {
  t.bits.put(tick + lives * 60, at[0], at[1], at[2], tick, v[0], v[1], v[2], lands, size, kind, own, lives, tint[0], tint[1], tint[2], 0)
}
/** From `a` to `b`, `half` metres to each side of that; `up` is the way out of the ground. */
export function mark(t: Thrown, tick: number, a: V3, b: V3, up: V3, half: number, much: number, lasts: number, own: number, kind: number = MARK.wet): void {
  t.marks.put(tick + lasts * 60, a[0], a[1], a[2], tick, b[0], b[1], b[2], much, up[0], up[1], up[2], half, kind, own, lasts, 0)
}
/** `flat`: how high it is for its length. */
export function lump(t: Thrown, tick: number, at: V3, v: V3, lands: number, lives: number, size: number, flat: number, own: number): void {
  t.lumps.put(tick + lives * 60, at[0], at[1], at[2], tick, v[0], v[1], v[2], lands, size, own, lives, flat)
}
