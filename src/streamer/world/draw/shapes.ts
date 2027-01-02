// A prop in all its shapes: as it is drawn near by, plain for whoever is far away, and for a tree with more or fewer leaves.
import { FLOATS, Sink, type V3 } from '../../deadwatch/ending/mesh'
import { Distant } from '../../roll/props/kit'
import { fleshed } from '../cast/craft/flesh'
import { BEVEL } from '../land/blocks'
import type { Prop } from '../types'
import { boughs, grows, leaves, under, type Boughs, type Thick } from './crown'
import { isWritten, writings, type Writing } from './reading'

/** From so many times its size away its plain version will do. */
const PLAIN = 13
/** A tree has all its leaves up to so many times its size, half of them up to the next, and a few large ones that hide its corners up to the last. */
const LEAFY = [7, 16, 42] as const
/** A bush smaller than this keeps the last ones for as long as a tree; and so many square metres of a crown have one large leaf in how many. */
const BUSH = 3, SPARSE = { every: 6, metres: 14 }

/** How it looks from up to so many times its size away, the nearest first: which corners of the mesh; `and` what is drawn with them. */
export interface Shape { first: number; n: number; upto: number; and?: readonly [first: number, n: number]; /** So many of them throw a shadow: what is written on it comes last. */ solid: number }
export interface Shaped {
  shapes: Shape[]
  /** How large it is round a point of its axis, and how high that lies. */
  r: number
  middle: number
  /** The box round it: its middle, and half its sides. */
  box: { mid: V3; half: V3 }
  /** What is written on it. */
  says: Writing[]
}
/** Where leaves begin in the mesh, and how far along its leaf each of those corners lies. */
export type Tips = [at: number, tip: Float32Array][]

/** How each prop looks from afar, for whoever works out the light that comes back from it (alp/bounce/): kept only while somebody wants it, and as he wants it. */
let roughly: { of: WeakMap<object, Float32Array>; as: (corners: Float32Array) => Float32Array } | null = null
export const keepsRough = (as: ((corners: Float32Array) => Float32Array) | null): void => { roughly = as && { of: roughly?.of ?? new WeakMap(), as } }
export const roughOf = (prop: object): Float32Array | null => roughly?.of.get(prop) ?? null

export function* shaped(mesh: Sink, prop: Pick<Prop, 'draw' | 'far' | 'between' | 'needles' | 'plain'>, tips: Tips): Generator<void, Shaped> {
  const lay = (data: Float32Array): void => {
    mesh.room(data.length / FLOATS)
    mesh.data.set(data, mesh.n)
    mesh.n += data.length
  }
  /** How many corners of each run throw a shadow: what somebody has written on it is laid behind them. */
  const solids = new Map<number, number>()
  const run = (draw: () => void): [number, number] => {
    const from = mesh.n, first = from / FLOATS
    draw()
    // (On next to nothing anything is written: then all of it stays where it lies.)
    let any = false
    for (let i = from + FLOATS - 1; i < mesh.n && !any; i += FLOATS * 3) any = isWritten(mesh.data[i]!)
    if (!any) {
      solids.set(first, (mesh.n - from) / FLOATS)
      return [first, (mesh.n - from) / FLOATS]
    }
    const all = mesh.data.slice(from, mesh.n), written = (i: number): boolean => isWritten(all[i + FLOATS - 1]!)
    let to = from
    for (const last of [false, true]) {
      if (last) solids.set(first, (to - from) / FLOATS)
      if (last && to === mesh.n) break
      for (let i = 0; i < all.length; i += FLOATS * 3) if (written(i) === last) {
        mesh.data.set(all.subarray(i, i + FLOATS * 3), to)
        to += FLOATS * 3
      }
    }
    return [first, (mesh.n - from) / FLOATS]
  }
  const near = run(() => {
    const s = new Sink()
    s.bevel = BEVEL
    prop.draw(s)
    const plain = fleshed(s, 2)
    lay(plain.data.subarray(0, plain.n))
  })
  let [reach, low, high] = [0, Infinity, -Infinity], [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity]
  for (let i = near[0] * FLOATS, d = mesh.data; i < mesh.n; i += FLOATS) {
    const x = d[i]!, y = d[i + 1]!, z = d[i + 2]!, r = x * x + z * z
    if (y < low) low = y
    if (y > high) high = y
    if (r > reach) reach = r
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (z < z0) z0 = z
    if (z > z1) z1 = z
  }
  const middle = near[1] ? (low + high) / 2 : 0
  const r = near[1] ? Math.sqrt(reach + ((high - low) / 2) ** 2) : 0
  const box: Shaped['box'] = near[1] ? { mid: [(x0 + x1) / 2, middle, (z0 + z1) / 2], half: [(x1 - x0) / 2, (high - low) / 2, (z1 - z0) / 2] } : { mid: [0, 0, 0], half: [0, 0, 0] }
  const says = writings(mesh.data, near[0] * FLOATS, (near[0] + near[1]) * FLOATS)
  const far = run(() => {
    const s = new Distant()
    ;(prop.far ?? prop.draw)(s)
    const plain = fleshed(s, 0)
    lay(plain.data.subarray(0, plain.n))
  })
  roughly?.of.set(prop, roughly.as(mesh.data.subarray(far[0] * FLOATS, (far[0] + far[1]) * FLOATS)))
  const { between } = prop
  const middling = between && run(() => {
    const s = new Sink()
    between.draw(s)
    lay(s.data.subarray(0, s.n))
  })
  const shape = ([first, n]: readonly [number, number], upto = Infinity, and?: Shape['and']): Shape => ({ first, n, upto, and, solid: solids.get(first) ?? n })
  const wood = boughs(mesh.data, ...near)
  if (middling) return { r, middle, box, says, shapes: [shape(near, prop.plain && r ? prop.plain / r : PLAIN), shape(middling, r ? between.upto / r : 0), shape(far)] }
  if (!grows(wood)) {
    if (near[1] - far[1] > near[1] * 0.15) return { r, middle, box, says, shapes: [shape(near, prop.plain && r ? prop.plain / r : PLAIN), shape(far)] }
    // From afar it is as good as the same, and nobody will ask for that one: a tenth of all corners had been packed and lain on the card for nobody (2027-01-02).
    mesh.n = far[0] * FLOATS
    return { r, middle, box, says, shapes: [shape(near)] }
  }
  yield
  const { needles } = prop
  const body = run(() => lay(under(mesh.data, ...near, 0.07 + r * 0.012)))
  const leafed = function* (of: Boughs, thick: Thick): Generator<void, [number, number]> {
    const { data, tip } = yield* leaves(of, r, thick)
    tips.push([mesh.n / FLOATS, tip])
    yield
    return run(() => lay(data))
  }
  const all = yield* leafed(wood, { every: 1, long: 1, round: !needles, needles })
  const half = yield* leafed(wood, { every: 2, long: 1.3, round: false, needles })
  const plain = boughs(mesh.data, ...far)
  const few = yield* leafed(plain, { every: Math.max(2, Math.min(SPARSE.every, Math.round(plain.area / SPARSE.metres))), long: r < BUSH ? 1.7 : 2.1, round: false, needles })
  return { r, middle, box, says, shapes: [shape(body, LEAFY[0], all), shape(body, LEAFY[1], half), shape(far, LEAFY[2] * Math.max(1, BUSH / r), few), shape(far)] }
}
