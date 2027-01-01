// What the light of the alp comes back from: everything that stands still, handed to the crew piece by piece (rust/jobs.ts `lay`), the nearest first. Nothing of it is kept here.
import { FLOATS, Sink } from '../../../../deadwatch/ending/mesh'
import { ALP } from '../../../alp/stuff'
import { ROOFS, SOFT } from '../../../alp/places/wood/plan'
import type { Room } from '../../../rust/jobs'
import type { Prop, V3, World } from '../../../types'

/** The pasture with its cliffs, the needle and the wall, and as high as the ridge of the hut: what lies outside of it is sky. */
export const ROOM: Room = { low: [-356, 0, -372], n: [188, 33, 156] }

/** How far apart points are wanted, where it is not two metres beside what stands there and four over open land (rust/src/points.rs): 0 a metre, 2 four; the last box that knows a place has it. */
const WISHES: readonly (readonly [low: V3, high: V3, size: 0 | 1 | 2])[] = [
  // Trunks far over his head, and behind the wall.
  [[-400, 100, -400], [-120, 200, -130], 2], [[-400, 0, -400], [400, 200, -345], 2],
  // The cellar and its door; the lane in the wood pile; the house of the hens.
  [[-20, 20, -42], [40, 42, 56], 0], [[-62, 20, -34], [-38, 46, 54], 0], [[-168, 32, 66], [-132, 50, 94], 0],
  // The hollow in the apple tree; the fallen trunk; the ice cave; the ledge behind the fall; the chapel.
  [[-214, 42, -48], [-184, 60, -14], 0], [[-222, 68, -212], [-190, 81, -176], 0], [[146, 100, -330], [204, 114, -302], 0], [[150, 70, -254], [178, 94, -226], 0], [[336, 80, -210], [364, 102, -182], 0],
]
export const wishes = (): Float32Array => Float32Array.from(WISHES.flatMap(([low, high, size]) => [...low, ...high, size]))

/** Where he may be: along every way and rail, and at every spot; so high his eyes are, and so far apart we ask. */
export function eyes(w: World, high = 2.6, apart = 7): Float32Array {
  const out: number[] = [], put = (p: V3): void => { out.push(p[0], p[1] + high, p[2]) }
  for (const { points } of [...Object.values(w.ways), ...w.rails]) points.forEach((b, i) => {
    const a = points[i - 1] ?? b, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / apart))
    for (let k = 1; k <= n; k++) put([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, a[2] + ((b[2] - a[2]) * k) / n])
  })
  for (const { at } of Object.values(w.spots)) put(at)
  return Float32Array.from(out)
}

type How = readonly [means: 'paint' | 'nothing' | 'colour' | 'spruce' | 'grown', colour?: V3, much?: number]
const MEANS = ['paint', 'nothing', 'colour', 'spruce', 'grown']
/** What is not laid as it is painted. Of leaves only a part of the blocks is there, for one sees through them. */
const HOW: Partial<Record<number, How>> = {
  [ALP.spruce]: ['spruce'], [ALP.sawn]: ['colour', [0.72, 0.56, 0.36]], [ALP.rot]: ['colour', [0.4, 0.26, 0.15]],
  [ALP.grown]: ['grown', undefined, 0.35], [ALP.leaf]: ['paint', undefined, 0.35], [ALP.petal]: ['paint', undefined, 0.35], [ALP.stalk]: ['paint', undefined, 0.35], [ALP.tuft]: ['paint', undefined, 0.35],
  [ALP.glass]: ['nothing'], [ALP.dew]: ['nothing'], [ALP.ice]: ['paint', undefined, 0.5], [ALP.shade]: ['nothing'],
}
export const stuffs = (): Float32Array => Float32Array.from({ length: 256 }, (_, i) => i).reduce((out, i) => {
  const [means, colour = [0, 0, 0], much = 1] = HOW[i] ?? ['paint']
  out.set([MEANS.indexOf(means), ...colour, much], i * 5)
  return out
}, new Float32Array(256 * 5))

/** Smaller than this, in metres round its middle, it throws back nothing that anybody would see. */
const SMALL = 1.2
/** The crowns of the spruces, which nobody sees: so high they begin, and so much of the sky they take where they are thickest. */
const CROWNS = { y: 126, thick: 0.82, cell: 8 }

export interface Piece { corners: Float32Array; frames?: Float32Array }
/** How a prop looks from afar: made by whoever draws it, before (shapes.ts). */
export type Rough = (p: Prop) => Float32Array | null
const plainly = (p: Prop): Float32Array => {
  const s = new Sink()
  ;(p.far ?? p.draw)(s)
  return s.data.slice(0, s.n)
}
const reach = (d: Float32Array): number => {
  let [low, high, r] = [Infinity, -Infinity, 0]
  for (let i = 0; i < d.length; i += FLOATS) [low, high, r] = [Math.min(low, d[i + 1]!), Math.max(high, d[i + 1]!), Math.max(r, Math.hypot(d[i]!, d[i + 2]!))]
  return Math.max((high - low) / 2, r)
}

/** The land is a piece of its own (`land`). `from`: where he is. */
export function* feed(w: World, from: V3, rough: Rough = plainly): Generator<Piece> {
  const away = (x: number, z: number): number => Math.hypot(x - from[0], z - from[2])
  const todo: { far: number; piece(): Piece | null }[] = []
  for (const { low, high, data } of w.blocks) todo.push({ far: away(Math.min(Math.max(from[0], low[0]), high[0]), Math.min(Math.max(from[2], low[2]), high[2])), piece: () => ({ corners: data }) })
  for (const { prop, at, n } of w.copies) {
    let far = Infinity
    for (let i = 0; i < n; i++) far = Math.min(far, away(at[i * 15]!, at[i * 15 + 2]!))
    todo.push({ far, piece() {
      const corners = rough(prop)
      if (!corners) return null
      const r = reach(corners), some: number[] = []
      for (let i = 0; i < n; i++) if (r * Math.hypot(at[i * 15 + 6]!, at[i * 15 + 7]!, at[i * 15 + 8]!) > SMALL) some.push(...at.subarray(i * 15, i * 15 + 15))
      return some.length ? { corners, frames: Float32Array.from(some) } : null
    } })
  }
  todo.push({ far: away(ROOFS[0]![0], ROOFS[0]![1]), piece: crowns })
  for (const { piece } of todo.sort((a, b) => a.far - b.far)) {
    const p = piece()
    if (p) yield p
  }
}
/** A lid over the wood with holes in it, thinner towards its edge, as `roofed_` has it (grove/light.ts). */
function crowns(): Piece {
  const s = new Sink(), { y, thick, cell } = CROWNS, out: number[] = []
  const roofed = (x: number, z: number): number => 1 - ROOFS.reduce((open, [rx, rz, r]) => { const u = Math.min(1, Math.max(0, (r - Math.hypot(x - rx, z - rz)) / SOFT)); return open * (1 - u * u * (3 - 2 * u)) }, 1)
  void s
  for (let x = -352; x < -120; x += cell) for (let z = -310; z < -130; z += cell) {
    const much = roofed(x + cell / 2, z + cell / 2) * thick
    if (much < 0.02) continue
    // As many leaves lie over one another as it takes: of each a third is there.
    for (let k = 0, left = 1; left > 1 - much && k < 8; k++, left *= 0.65) {
      const p = [[x, z], [x, z + cell], [x + cell, z + cell], [x, z], [x + cell, z + cell], [x + cell, z]]
      for (const order of [p, [...p].reverse()]) for (const [a, b] of order) out.push(a!, y + k * 0.7, b!, 0, order === p ? 1 : -1, 0, 0.2, 0.28, 0.12, ALP.leaf)
    }
  }
  return { corners: Float32Array.from(out) }
}
