// What grows on a skin: locks of hair, feathers, down, each a little leaf of its own that comes out of it, lies the way it lies there, follows the body under it and goes where the
// bones take it. So the outline of whoever has it is one of hair, and not of clay.
import { add, cross, dot, len, mul, unit, type V3 } from '../../../deadwatch/ending/mesh'
import { FIRST, Heap, melt, NUMBERS, type Coat, type Shape } from './clay'

type Of = number | ((p: V3) => number)
export interface Planted {
  /** Metres from one to the next, in the finest net. */
  every: number
  /** Which way it lies at a point; what of that goes into the skin or out of it does not count. */
  way(p: V3, out: V3): V3
  /** Its length, and half its width, in metres. */
  long: Of
  wide: Of
  /** How far it stands off where it comes out, in radians; and how much of that it has lost at its tip. More than it had: it curls back to the skin. */
  lift?: Of
  curl?: Of
  /** How many of them stay: 1 all, 0 none. */
  where?(p: V3, out: V3): number
  /** Half its width from root to tip, in parts of `wide`; it ends in a point where the last is 0. So many numbers, so many rows of corners. */
  leaf?: readonly number[]
  /** It has a middle, with a shaft in it: a feather. */
  shaft?: boolean
  /** How unlike each other they are, 0 to 1: the way they lie, how long they are. */
  wild?: number
  /** How far it winds to and fro on its way, in radians. */
  wave?: number
  /** How round one is from side to side, 0 to 1. */
  round?: number
  /** How dark it is where it comes out, under the others: 1 not at all. */
  root?: number
  /** Only near by: `1` not in the coarsest net, `2` only in the finest. */
  near?: 1 | 2
}
/** So much farther apart and wider they are in each net, the coarsest first. */
const FEWER = [2.7, 1.6, 1, 1] as const
/** What a lock says in place of a seam is half its width. The skin under it says this, and is dark; one on which nothing grows in this net says nothing (figure.ts), and is as light as they would be. */
export const COATED = 8.5
const LOCK = [0.62, 1, 0.74, 0], FEATHER = [0.42, 0.86, 1, 0.8, 0.3]

const roll = (n: number, k: number): number => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v) }
const of = (v: Of | undefined, p: V3, or = 0): number => (typeof v === 'function' ? v(p) : v ?? or)

/** Plants them all over a shape. */
export function* plant(into: Heap, shape: Shape, how: Planted, level: number, coat: Coat): Generator<void> {
  const k = FEWER[level]!, every = how.every * k, wild = how.wild ?? 0.5, round = how.round ?? 0.6, root = how.root ?? 0.45
  const leaf = level ? how.leaf ?? (how.shaft ? FEATHER : LOCK) : how.shaft ? [0.6, 1, 0.45] : [0.9, 0.9, 0]
  const roots = new Heap(), plain: Coat = { stuff: 0, paints: 0, wrap: (p) => p, marks: () => [9, 9, 9, 0] }
  yield* melt(roots, shape, every, plain)
  const d = roots.data, cols = how.shaft ? 3 : 2
  for (let i = 0, at = 0; at < roots.n; i++, at += NUMBERS) {
    if (i % 30 === 29) yield
    let p: V3 = [d[at]!, d[at + 1]!, d[at + 2]!], n: V3 = [d[at + 3]!, d[at + 4]!, d[at + 5]!]
    if (how.where && how.where(p, n) <= roll(i, 1)) continue
    // Where it would stand straight out of the skin it hangs down instead: every round end had a bald spot.
    const lies = (out: V3): V3 | null => { const w = unit(how.way(p, out)), flat = add(w, out, -dot(w, out)), l = len(flat), hangs = l < 0.45 ? add(flat, add([0, -1, 0], out, out[1]), 0.45 - l) : flat; return len(hangs) > 1e-3 ? unit(hangs) : null }
    let w = lies(n)
    if (!w) continue
    // Not in the corners of a net: a step aside, and back onto the skin.
    p = add(add(p, w, (roll(i, 2) - 0.5) * 0.9 * every), cross(n, w), (roll(i, 3) - 0.5) * 0.9 * every)
    p = add(p, n, -shape.at(...p))
    n = unit(shape.slope(...p))
    w = lies(n)
    if (!w) continue
    const turn = (roll(i, 4) - 0.5) * wild * 1.3, side0 = cross(n, w)
    let go = unit(add(mul(w, Math.cos(turn)), side0, Math.sin(turn)))
    const long = of(how.long, p) * (1 + (roll(i, 5) - 0.5) * wild) * (level ? 1 : 1.35), wide = of(how.wide, p) * k * (1 + (roll(i, 6) - 0.5) * wild * 0.6)
    const lift = of(how.lift, p, 0.12) * (1 + (roll(i, 7) - 0.5) * wild), curl = of(how.curl, p, 0)
    const { bones, weights } = shape.held(...p), marks = [...coat.marks(p)], own = roll(i, 8), first = into.next, rows = leaf.length
    marks[1] = Math.min(8, wide)
    let o = add(p, n, -0.04 * long), high = 0
    for (let j = 0; j < rows; j++) {
      const t = j / (rows - 1)
      if (j) {
        const a = lift - curl * (t - 0.5 / (rows - 1)), step = long / (rows - 1)
        if (how.wave) { const by = how.wave * Math.cos(t * 5.5 + own * 6.3); go = unit(add(mul(go, Math.cos(by)), cross(n, go), Math.sin(by))) }
        high += Math.sin(a) * step
        o = add(o, go, Math.cos(a) * step)
        // Over the body as it bends under it: as high above it as it has come by now.
        const off = shape.at(...o), out = shape.slope(...o)
        if (len(out) > 0.2) n = unit(out)
        o = add(o, n, Math.max(-step, Math.min(step, Math.max(high, 0.02 * long) - off)))
        const flat = add(go, n, -dot(go, n))
        if (len(flat) > 1e-3) go = unit(flat)
      }
      const s = cross(n, go), half = wide * leaf[j]!, shade = j || !level ? root + (1 - root) * Math.min(1, t * 1.25) : root
      const put = (x: number): void => {
        const out = unit(add(add(n, s, x * round), go, how.shaft ? 0.1 + 0.3 * t : 0.12))
        // A feather is hollow below: its shaft lies highest.
        const q = add(add(o, s, half * x), n, how.shaft ? (0.16 * wide * (1 - Math.abs(x)) - 0.05 * wide) * Math.min(1, t * 3) : 0)
        into.corner(q, out, bones, weights, coat, [x, t, own], marks, into.next === first ? FIRST - shade : -shade)
      }
      if (half) for (let c = 0; c < cols; c++) put((c / (cols - 1)) * 2 - 1)
      else put(0)
      if (!j) continue
      const b = first + j * cols
      for (let c = 0; c < cols - 1; c++) {
        const a = b - cols + c
        if (half) into.ix.push(a, a + 1, b + c, a + 1, b + c + 1, b + c)
        else into.ix.push(a, a + 1, b)
      }
    }
  }
}

/** One that is set by hand and does not follow a skin: a feather of a wing or a tail, a lash, a whisker. */
export interface Leaf {
  /** Its shaft, from root to tip. */
  path(t: number): V3
  /** Which way its face looks. */
  out: V3 | ((t: number) => V3)
  wide: number
  leaf?: readonly number[]
  shaft?: boolean
  round?: number
  root?: number
}
export function leaves(into: Heap, all: readonly Leaf[], level: number, bone: number, coat: Coat): void {
  all.forEach(({ path, out, wide, leaf = [0.42, 0.86, 1, 0.8, 0.3], shaft, round = 0.5, root = 0.7 }, i) => {
    const shape = level ? leaf : [leaf[0]!, leaf[leaf.length >> 1]!, leaf.at(-1)!], rows = shape.length, first = into.next, own = roll(i, 8), cols = shaft ? 3 : 2
    for (let j = 0; j < rows; j++) {
      const t = j / (rows - 1), o = path(t), way = add(path(Math.min(1, t + 0.02)), path(Math.max(0, t - 0.02)), -1), up = typeof out === 'function' ? out(t) : out
      const go = unit(way), n = unit(add(up, go, -dot(up, go))), s = cross(n, go), half = wide * shape[j]!, marks = [...coat.marks(o)]
      marks[1] = Math.min(8, wide)
      const put = (x: number): void => into.corner(add(add(o, s, half * x), n, shaft ? -0.16 * wide * Math.abs(x) : 0), unit(add(add(n, s, x * round), go, 0.12)), [bone], [1], coat, [x, t, own], marks, root + (0.99 - root) * Math.min(1, t * 1.6))
      if (half) for (let c = 0; c < cols; c++) put((c / (cols - 1)) * 2 - 1)
      else put(0)
      const b = first + j * cols
      if (j) for (let c = 0; c < cols - 1; c++) {
        const a = b - cols + c
        if (half) into.ix.push(a, a + 1, b + c, a + 1, b + c + 1, b + c)
        else into.ix.push(a, a + 1, b)
      }
    }
  })
}
