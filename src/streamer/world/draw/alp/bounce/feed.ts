// What the light of the alp comes back from: everything that stands still, handed to the crew piece by piece (rust/jobs.ts `lay`), the nearest first. Nothing of it is kept here.
import { add, cross, FLOATS, Sink, unit, type RGB } from '../../../../deadwatch/ending/mesh'
import { ALP } from '../../../alp/stuff'
import { ROOFS, SOFT } from '../../../alp/places/wood/plan'
import { SPRAY, WOOD, type Crown } from '../../../alp/flora/leaves'
import type { Block, Prop, V3, World } from '../../../types'
import { PACKED } from '../../gpu'
import { list, triangles } from './triangles'

/** How far apart points are wanted, where it is not two metres beside what stands there and four over open land (rust/src/points.rs): 0 a metre, 2 four; the last box that knows a place has it. */
const WISHES: readonly (readonly [low: V3, high: V3, size: 0 | 1 | 2])[] = [
  // Trunks far over his head, and behind the wall.
  [[-400, 100, -400], [-120, 200, -130], 2], [[-400, 0, -400], [400, 200, -345], 2],
  // The aisle of the cellar with what stands beside it, and its door; the house of the hens.
  [[-4, 22, -38], [22, 41, 50], 0], [[-168, 32, 66], [-132, 50, 94], 0],
  // The hollow in the apple tree; the fallen trunk; the ice cave; the ledge behind the fall; the chapel.
  [[-214, 42, -48], [-184, 60, -14], 0], [[-222, 68, -212], [-190, 81, -176], 0], [[146, 100, -330], [204, 114, -302], 0], [[150, 70, -254], [178, 94, -226], 0], [[336, 80, -210], [364, 102, -182], 0],
]
export const wishes = (): Float32Array => Float32Array.from(WISHES.flatMap(([low, high, size]) => [...low, ...high, size]))

/** Boards with a finger's breadth between them: a block is wider than that, and in the house of the hens it had been night. So much of them is there. */
const GAPS: readonly (readonly [low: V3, high: V3, much: number])[] = [[[-170, 32, 64], [-130, 51, 96], 0.68]]
export const gaps = (): Float32Array => Float32Array.from(GAPS.flatMap(([low, high, much]) => [...low, ...high, much]))

/** Where he may be: along every way and rail, and at every spot, as high as his eyes are; three numbers each. */
export function* eyes(w: World, high = 2.6, apart = 9): Generator<void, Float32Array> {
  const out: number[] = []
  for (const { points } of [...Object.values(w.ways), ...w.rails]) {
    for (let i = 0; i < points.length; i++) {
      const b = points[i]!, a = points[i - 1] ?? b, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / apart))
      for (let k = 1; k <= n; k++) out.push(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n + high, a[2] + ((b[2] - a[2]) * k) / n)
    }
    yield
  }
  for (const { at } of Object.values(w.spots)) out.push(at[0], at[1] + high, at[2])
  return Float32Array.from(out)
}

/** Those of a block of the map, whose corners are packed for the card (draw/gpu.ts `pack`), from the `from`-th corner to the `upto`-th. */
function ofBlock({ packed }: Block, from: number, upto: number): Float32Array {
  const f = new Float32Array(packed.buffer, packed.byteOffset, packed.byteLength >> 2), n = new Int8Array(packed.buffer, packed.byteOffset, packed.byteLength), to = list((upto - from) / 3), F = PACKED / 4
  for (let i = from; i < upto; i += 3) {
    const a = i * F, b = a + F, c = b + F, p = i * PACKED, q = p + PACKED, s = q + PACKED
    to.next(f[a]!, f[a + 1]!, f[a + 2]!, f[b]!, f[b + 1]!, f[b + 2]!, f[c]!, f[c + 1]!, f[c + 2]!, n[p + 12]! + n[q + 12]! + n[s + 12]!, n[p + 13]! + n[q + 13]! + n[s + 13]!, n[p + 14]! + n[q + 14]! + n[s + 14]!, packed[p + 16]!, packed[p + 17]!, packed[p + 18]!, packed[p + 19]!)
  }
  return to.all()
}

/** Smaller than this, in metres round its middle, it throws back nothing that anybody would see. */
const SMALL = 1.2
/** So many triangles at a time are a millisecond on a slow machine, and two before the browser has warmed to it. */
const MOST = 2500
/** The crowns of the spruces, which nobody sees: so high they begin, and so much of the sky they take where they are thickest. */
const CROWNS = { y: 116, thick: 0.5, cell: 8 }

export interface Piece { triangles: Float32Array; frames?: Float32Array }
/** How a prop looks from afar, packed: kept by whoever draws it (shapes.ts). */
export type Rough = (p: Prop) => Float32Array | null
const plainly = (p: Prop): Float32Array => {
  const s = new Sink()
  ;(p.far ?? p.draw)(s)
  return triangles(s.data, s.n)
}
const reach = (d: Float32Array): number => {
  let [low, high, r] = [Infinity, -Infinity, 0]
  for (let i = 0; i < d.length; i += 10) for (let k = i; k < i + 9; k += 3) {
    low = Math.min(low, d[k + 1]!)
    high = Math.max(high, d[k + 1]!)
    r = Math.max(r, d[k]! * d[k]! + d[k + 2]! * d[k + 2]!)
  }
  return Math.max((high - low) / 2, Math.sqrt(r))
}

/** All but the land, and how far it is from him (`from`), the nearest first. */
export function* feed(w: World, from: V3, rough: Rough = plainly, crown: Crown | null = null): Generator<void, readonly { far: number; piece(): Piece | null }[]> {
  const away = (x: number, z: number): number => Math.hypot(x - from[0], z - from[2])
  const todo: { far: number; piece(): Piece | null }[] = []
  for (const b of w.blocks) {
    const { low, high, n } = b, far = away(Math.min(Math.max(from[0], low[0]), high[0]), Math.min(Math.max(from[2], low[2]), high[2]))
    for (let i = 0; i < n; i += MOST * 3) todo.push({ far, piece: () => ({ triangles: ofBlock(b, i, Math.min(n, i + MOST * 3)) }) })
  }
  for (const { prop, at, n } of w.copies) {
    let far = Infinity
    for (let i = 0; i < n; i++) far = Math.min(far, away(at[i * 15]!, at[i * 15 + 2]!))
    if (todo.length % 60 === 0) yield
    todo.push({ far, piece() {
      const plain = rough(prop)
      if (!plain?.length) return null
      const r = reach(plain), some: number[] = []
      for (let i = 0; i < n; i++) if (r * Math.hypot(at[i * 15 + 6]!, at[i * 15 + 7]!, at[i * 15 + 8]!) > SMALL) some.push(...at.subarray(i * 15, i * 15 + 15))
      return some.length ? { triangles: plain, frames: Float32Array.from(some) } : null
    } })
  }
  todo.push({ far: away(ROOFS[0]![0], ROOFS[0]![1]), piece: crowns })
  if (crown) {
    const { sprays, wood } = crown, far = away(sprays[0]!, sprays[2]!), some = 1000, handfuls = 400 // (of four triangles each)
    for (let i = 0; i < wood.order.length; i += some * 3) todo.push({ far, piece: () => wooden(crown, i, Math.min(wood.order.length, i + some * 3)) })
    for (let i = 0; i < sprays.length; i += handfuls * SPRAY) todo.push({ far, piece: () => leafy(sprays.subarray(i, i + handfuls * SPRAY)) })
  }
  yield
  return todo.sort((a, b) => a.far - b.far)
}
/** Some of the wood of a crown. */
function wooden({ wood: { corners, order } }: Crown, from: number, to: number): Piece {
  const out = new Float32Array((to - from) * FLOATS)
  for (let i = from, o = 0; i < to; i++, o += FLOATS) {
    const k = order[i]! * WOOD
    for (let a = 0; a < 9; a++) out[o + a] = corners[k + a]!
    out[o + 9] = ALP.bark
  }
  return { triangles: triangles(out) }
}
/** Some of its leaves: for each handful a square that lies as they do, to be seen from both sides. */
function leafy(sprays: Float32Array): Piece {
  const out = new Float32Array((sprays.length / SPRAY) * 12 * FLOATS), GREEN: RGB = [0.3, 0.44, 0.14]
  let o = 0
  for (let i = 0; i < sprays.length; i += SPRAY) {
    const at: V3 = [sprays[i]!, sprays[i + 1]!, sprays[i + 2]!], way = unit([sprays[i + 3]!, sprays[i + 4]!, sprays[i + 5]!]), r = sprays[i + 6]!
    const side = unit(cross(way, Math.abs(way[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), n = cross(side, way), p = [[0, -1], [0, 1], [1, 1], [1, -1]].map(([u, v]) => add(add(at, way, u! * r), side, v! * r * 0.6))
    for (const [order, k] of [[[0, 1, 2, 0, 2, 3], 1], [[0, 2, 1, 0, 3, 2], -1]] as const) for (const q of order) {
      out.set([...p[q]!, n[0] * k, n[1] * k, n[2] * k, ...GREEN, ALP.leaf], o)
      o += FLOATS
    }
  }
  return { triangles: triangles(out) }
}
/** A lid over the wood with holes in it, thinner towards its edge, as `roofed_` has it (grove/light.ts). */
function crowns(): Piece {
  const { y, thick, cell } = CROWNS, out: number[] = []
  const roofed = (x: number, z: number): number => 1 - ROOFS.reduce((open, [rx, rz, r]) => { const u = Math.min(1, Math.max(0, (r - Math.hypot(x - rx, z - rz)) / SOFT)); return open * (1 - u * u * (3 - 2 * u)) }, 1)
  for (let x = -352; x < -120; x += cell) for (let z = -310; z < -130; z += cell) {
    const much = roofed(x + cell / 2, z + cell / 2) * thick
    if (much < 0.02) continue
    // As many leaves lie over one another as it takes: of each a third is there.
    for (let k = 0, left = 1; left > 1 - much && k < 8; k++, left *= 0.65) {
      const p = [[x, z], [x, z + cell], [x + cell, z + cell], [x, z], [x + cell, z + cell], [x + cell, z]]
      for (const order of [p, [...p].reverse()]) for (const [a, b] of order) out.push(a!, y + k * 0.7, b!, 0, order === p ? 1 : -1, 0, 0.2, 0.28, 0.12, ALP.leaf)
    }
  }
  return { triangles: triangles(Float32Array.from(out)) }
}
