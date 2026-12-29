import { bodiesNear } from '../ride/bodies'
import { groundAt, touching } from '../ride/ground'
import { filled } from '../ride/sight'
import { waterAt } from '../ride/water'
import type { State, V3, World } from '../types'

// A way round whatever is in the way: the title that lies where it came down, a wall one has fallen off, the post of a gate. The ground about
// him in squares of a metre, and the shortest way over them.

/** So many squares to each side of him; all of them; and how many he looks at before he takes the best he has seen. */
const FAR = 18, SIDE = 2 * FAR + 1, LOOKS = 700
/** What he rolls up from one square to the next, and down; what a drop costs, and water, and something close by, in metres. */
const UP = 0.6, DOWN = 2.6, DROPS = 6, WADES = 5, CLOSE = 1.6
/** So deep under the water he swims. */
const SWIMS = 0.5
/** Half of what he takes up, and with room to spare. */
const HIS = 0.95, ROOM = 1.7

interface Square { i: number; j: number; y: number; cost: number; left: number; from: Square | null; done: boolean }

/** From where he is to `to`, or to where he can get that is nearest to it. */
export function around(w: World, s: State, to: V3): V3[] {
  const { at } = s.ride
  const [near, full] = [bodiesNear(w, s), filled(w, s)]
  const far = Math.hypot(to[0] - at[0], to[2] - at[2])
  // Farther than he looks he goes for the point at the edge of it.
  const k = Math.min(1, (FAR - 1) / (far || 1))
  const goal = [(to[0] - at[0]) * k, (to[2] - at[2]) * k] as const
  const left = (i: number, j: number): number => Math.hypot(i - goal[0], j - goal[1])
  const all = new Map<number, Square>()
  const key = (i: number, j: number): number => (i + FAR) * SIDE + j + FAR
  const first: Square = { i: 0, j: 0, y: at[1], cost: 0, left: left(0, 0), from: null, done: false }
  const open = [first]
  all.set(key(0, 0), first)
  let best = first
  for (let n = 0; n < LOOKS && open.length; n++) {
    let m = 0
    for (let q = 1; q < open.length; q++) if (open[q].cost + open[q].left < open[m].cost + open[m].left) m = q
    const here = open.splice(m, 1)[0]
    here.done = true
    if (here.left < best.left) best = here
    if (best.left < 0.8) break
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const [x, z] = [here.i + i, here.j + j]
      if ((!i && !j) || Math.max(Math.abs(x), Math.abs(z)) > FAR) continue
      const old = all.get(key(x, z))
      if (old?.done) continue
      const [px, pz] = [at[0] + x, at[2] + z]
      const ground = groundAt(w, near, px, here.y + 0.9, pz)?.y
      if (ground === undefined) continue
      // Over deep water he swims, and gets out where the bank is low.
      const water = waterAt(w, px, pz) ?? -1e9
      const [y, wades] = [Math.max(ground, water - SWIMS), water > ground + SWIMS]
      if (y - here.y > UP || here.y - y > DOWN) continue
      const mid: V3 = [px, y + 1.15, pz]
      const wall = (r: number): boolean => full(mid, r) || touching(w, near, mid, r).some((c) => c.n[1] < 0.6)
      if (wall(HIS)) continue
      const cost = here.cost + Math.hypot(i, j) + (here.y - y > 0.8 ? DROPS : 0) + (wades ? WADES : 0) + (wall(ROOM) ? CLOSE : 0)
      if (old && old.cost <= cost) continue
      const next: Square = { i: x, j: z, y, cost, left: left(x, z), from: here, done: false }
      all.set(key(x, z), next)
      if (old) open.splice(open.indexOf(old), 1)
      open.push(next)
    }
  }
  const out: V3[] = []
  for (let q: Square | null = best; q?.from; q = q.from) out.unshift([at[0] + q.i, q.y, at[2] + q.j])
  return out
}
