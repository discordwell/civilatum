import { edge } from '../../alp/height'
import { netOf, rolls } from '../../isle/route'
import { waterAt } from '../../ride/water'
import type { V3, World } from '../../types'

// From wherever he stands to a road on which it goes on: over the open land, round fences, houses and steep banks. The net of the roads (isle/route.ts) knows only which of its points is nearest, and behind the hens' house that had been one on the other side of the wire (2027-01-01).

/** Squares of so many metres; so many of them are looked at in one go, at most; and when he comes to a road it goes on for so many more, for the next one may be better. */
const CELL = 4, MOST = 260, MORE = 34
/** So much higher or lower the next one may lie. */
const UP = 2.4, DOWN = 3.2
/** So near to a point of the net one is on it. */
const ON = 3.4
const WIDE = 1000
const keyOf = (i: number, k: number): number => (i + 500) * WIDE + k + 500

/** What is known of the land so far, for each world: how high each square is, and whether one gets from it to each of its eight neighbours. It does not change, so it is asked only once. */
interface Known { high: Map<number, number>; open: Map<number, boolean>; nodes: Map<number, number[]> }
const known = new WeakMap<World, Known>()
const SIDES = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] as const

/** One can be there: ground that is no cliff, no deep water, and not the very edge. */
function height(w: World, k: Known, c: number, x: number, z: number, from: number): number {
  const had = k.high.get(c)
  if (had !== undefined) return had
  const g = edge(x, z) > 2.5 ? w.solid.under(x, from + 3, z) : null, water = g && waterAt(w, x, z), y = !g || g.n[1] < 0.74 || (water !== null && water !== undefined && water > g.y + 0.6) ? NaN : g.y
  k.high.set(c, y)
  return y
}
function opens(w: World, a: V3, b: V3): boolean {
  if (b[1] - a[1] > UP || a[1] - b[1] > DOWN) return false
  const mid = w.solid.under((a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 1.6, (a[2] + b[2]) / 2)
  if (!mid || mid.y > Math.max(a[1], b[1]) + 1 || mid.y < Math.min(a[1], b[1]) - 1.6) return false
  return [0.9, 2.3].every((up) => !w.solid.ray([a[0], a[1] + up, a[2]], [b[0], b[1] + up, b[2]]))
}

export interface Reach { /** Step by step, from him to the road. */ path: V3[]; /** Which point of the net that is; -1: he is not known to get to any. */ node: number; metres: number }
/** The way to the road from which it is shortest: `left` says how far it is from a point of the net to where he wants to go. `goal`: or straight there, if that comes first. */
export function reach(w: World, at: V3, goal: V3, left: (node: number) => number): Reach | null {
  const net = netOf(w)
  let k = known.get(w)
  if (!k) {
    known.set(w, k = { high: new Map(), open: new Map(), nodes: new Map() })
    for (let i = 0; i < net.n; i++) { const c = keyOf(Math.round(net.x[i]! / CELL), Math.round(net.z[i]! / CELL)), l = k.nodes.get(c); if (l) l.push(i); else k.nodes.set(c, [i]) }
  }
  const i0 = Math.round(at[0] / CELL), k0 = Math.round(at[2] / CELL), first = keyOf(i0, k0), cost = new Map([[first, 0]]), prev = new Map<number, number>(), places = new Map<number, V3>([[first, at]]), done = new Set<number>()
  const open: number[] = [first]
  let best: { c: number; node: number; metres: number } | null = null, more = MORE
  for (let n = 0; open.length && n < MOST && more > 0; n++) {
    let q = 0
    for (let j = 1; j < open.length; j++) if (cost.get(open[j]!)! < cost.get(open[q]!)!) q = j
    const c = open[q]!, here = places.get(c)!, gone = cost.get(c)!
    open[q] = open.at(-1)!
    open.pop()
    if (done.has(c)) continue
    done.add(c)
    if (best) more--
    if (Math.hypot(goal[0] - here[0], goal[2] - here[2]) < 7 && rolls(w, here, goal)) { const metres = gone + Math.hypot(goal[0] - here[0], goal[2] - here[2]); if (!best || metres < best.metres) best = { c, node: -1, metres } }
    const ci = Math.floor(c / WIDE) - 500, ck = (c % WIDE) - 500
    for (let di = -1; di <= 1; di++) for (let dk = -1; dk <= 1; dk++) for (const i of k.nodes.get(keyOf(ci + di, ck + dk)) ?? []) {
      const off = Math.hypot(net.x[i]! - here[0], net.z[i]! - here[2]), metres = gone + off + left(i)
      if (off > ON || Math.abs(net.y[i]! - here[1]) > 1.6 || metres === Infinity || (best && metres >= best.metres)) continue
      if (off < 0.5 || rolls(w, here, [net.x[i]!, net.y[i]!, net.z[i]!])) best = { c, node: i, metres }
    }
    SIDES.forEach(([di, dk], side) => {
      const to = keyOf(ci + di, ck + dk), far = gone + CELL * (di && dk ? 1.414 : 1)
      if (done.has(to) || far >= (cost.get(to) ?? Infinity)) return
      const x = (ci + di) * CELL, z = (ck + dk) * CELL, y = height(w, k!, to, x, z, here[1])
      if (Number.isNaN(y)) return
      const e = c * 8 + side, next: V3 = [x, y, z]
      // From the middle of a square to the middle of the next one it is always the same; from where he stands it is not.
      let is = c === first ? undefined : k!.open.get(e)
      if (is === undefined) { is = opens(w, here, next); if (c !== first) k!.open.set(e, is) }
      if (!is) return
      cost.set(to, far)
      prev.set(to, c)
      places.set(to, next)
      open.push(to)
    })
  }
  if (!best) return null
  const path: V3[] = []
  for (let c: number | undefined = best.c; c !== undefined; c = prev.get(c)) path.push(places.get(c)!)
  path.reverse()
  return { path, node: best.node, metres: best.metres }
}
