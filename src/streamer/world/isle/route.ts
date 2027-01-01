import { waterAt } from '../ride/water'
import type { V3, World } from '../types'

// The roads as a net: how far it is from anywhere to a point, and which way one has to go. Passengers point along it, the
// autopilot and the old car follow it.

/** Points of two roads nearer than this are one crossing. */
const MEET = 4.5
/** Farther than this from any road one goes straight there. */
const LOST = 60
/** Metres from the island's middle within which a road counts three times. */
const INNER = 155

interface Net { x: Float32Array; y: Float32Array; z: Float32Array; n: number; from: Int32Array; to: Int32Array; cost: Float32Array; cells: Map<number, number[]> }
const CELL = 12
const key = (x: number, z: number): number => Math.floor(x / CELL) * 1024 + Math.floor(z / CELL)

const nets = new WeakMap<World, Net>()
export function netOf(w: World): Net {
  const old = nets.get(w)
  if (old) return old
  // In a yard or a street nobody has laid a road; there one goes as the autopilot does, a little unwillingly.
  const tours = w.map.places.map((p) => `${p.id}.tour`)
  const roads = [...(w.map.roads ?? []), ...w.map.places.flatMap((p) => p.roads ?? [])].map((r) => r.id).concat(tours).map((id) => w.ways[id]).filter(Boolean)
  const at: V3[] = []
  const links: [number, number, number][] = []
  const cells = new Map<number, number[]>()
  // Nobody wants to go through the middle, where the mountain is: the ring road is the way round.
  const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  const cost = (a: V3, b: V3): number => {
    const [x, r] = [(a[0] + b[0]) / 2, Math.hypot(a[0] + b[0], a[2] + b[2]) / 2]
    // From the plate to the beach it is as far to the left as to the right: then by the singing road.
    return far(a, b) * (r < INNER ? 3 : r < 180 && x > 0 ? 1.03 : 1)
  }
  // Somebody has built something on a road (the porch between the two sheds of the wooden town): there one goes as the autopilot does.
  const blocked = (a: V3, b: V3): boolean => w.solid.ray([a[0], a[1] + 0.9, a[2]], [b[0], b[1] + 0.9, b[2]]) !== null
  for (const road of roads) {
    const first = at.length
    const tour = tours.includes(road.id)
    for (const p of road.points) {
      const i = at.length
      for (let cx = -1; cx <= 1; cx++) for (let cz = -1; cz <= 1; cz++)
        for (const j of cells.get(key(p[0] + cx * CELL, p[2] + cz * CELL)) ?? [])
          if (j < first && far(at[j], p) < MEET) links.push([i, j, cost(at[j], p)])
      if (i > first) links.push([i, i - 1, cost(at[i - 1], p) * (tour ? 1.5 : blocked(at[i - 1], p) ? 9 : 1)])
      at.push(p)
    }
    // One that goes round is closed: from one side of its joint to the other it had been all the way round, a mile (the alp, 2027-01-01).
    if (road.loop && at.length - first > 2 && far(at[first], at[at.length - 1]) < CELL) links.push([at.length - 1, first, cost(at[at.length - 1], at[first])])
    for (let i = first; i < at.length; i++) {
      const k = key(at[i][0], at[i][2])
      const cell = cells.get(k)
      if (cell) cell.push(i)
      else cells.set(k, [i])
    }
  }
  // Some lie by themselves, a beach away from the next: over the sand to where that is nearest.
  const group = at.map((_, i) => i)
  const head = (i: number): number => {
    while (group[i] !== i) i = group[i] = group[group[i]]
    return i
  }
  for (const [i, j] of links) group[head(i)] = head(j)
  for (;;) {
    const home = head(0)
    let best = { i: -1, j: -1, d: Infinity }
    for (let i = 0; i < at.length; i++) if (head(i) !== home) for (let j = 0; j < at.length; j++) if (head(j) === home) {
      const d = Math.abs(at[i][0] - at[j][0]) + Math.abs(at[i][2] - at[j][2])
      if (d < best.d) best = { i, j, d }
    }
    if (best.i < 0) break
    links.push([best.i, best.j, cost(at[best.i], at[best.j]) * 1.5])
    group[head(best.i)] = home
  }
  const n = at.length
  const from = new Int32Array(n + 1)
  for (const [a, b] of links) {
    from[a + 1]++
    from[b + 1]++
  }
  for (let i = 0; i < n; i++) from[i + 1] += from[i]
  const next = from.slice()
  const [to, costs] = [new Int32Array(links.length * 2), new Float32Array(links.length * 2)]
  for (const [a, b, c] of links) {
    to[next[a]] = b
    costs[next[a]++] = c
    to[next[b]] = a
    costs[next[b]++] = c
  }
  const net: Net = { n, from, to, cost: costs, cells, x: Float32Array.from(at, (p) => p[0]), y: Float32Array.from(at, (p) => p[1]), z: Float32Array.from(at, (p) => p[2]) }
  nets.set(w, net)
  return net
}

/** The nearest point of a road, or -1 where there is none within reach. */
function nearest(net: Net, x: number, y: number, z: number, reach: number): number {
  let [best, d] = [-1, reach]
  const r = Math.ceil(reach / CELL)
  for (let cx = -r; cx <= r; cx++) for (let cz = -r; cz <= r; cz++) for (const i of net.cells.get(key(x + cx * CELL, z + cz * CELL)) ?? []) {
    const far = Math.hypot(net.x[i] - x, (net.y[i] - y) * 2, net.z[i] - z)
    if (far < d) [best, d] = [i, far]
  }
  return best
}

/** The point of the net nearest to somebody, or -1. */
export const nextTo = (w: World, at: V3, reach: number): number => nearest(netOf(w), at[0], at[1], at[2], reach)

/** From each point of the net to a goal: what the way costs, by which it is chosen, and how many metres it is. */
interface Field { cost: Float32Array; metres: Float32Array }
const fields = new WeakMap<World, Map<string, Field>>()
function fieldTo(w: World, goal: V3): Field {
  let all = fields.get(w)
  if (!all) fields.set(w, all = new Map())
  const name = `${Math.round(goal[0])} ${Math.round(goal[2])}`
  const old = all.get(name)
  if (old) return old
  const net = netOf(w), d = new Float32Array(net.n).fill(Infinity), metres = new Float32Array(net.n).fill(Infinity), field: Field = { cost: d, metres }
  all.set(name, field)
  const start = nearest(net, goal[0], goal[1], goal[2], 160)
  if (start < 0) return field
  d[start] = metres[start] = Math.hypot(net.x[start] - goal[0], net.z[start] - goal[2])
  // The net has few thousand points and short edges: buckets of a metre are quicker than a heap, and shorter to write.
  const buckets: number[][] = [];
  (buckets[Math.floor(d[start])] = [start])
  for (let b = 0; b < buckets.length; b++) for (const i of buckets[b] ?? []) {
    if (Math.floor(d[i]) !== b) continue
    for (let k = net.from[i]; k < net.from[i + 1]; k++) {
      const [j, far] = [net.to[k], d[i] + net.cost[k]]
      if (far >= d[j]) continue
      d[j] = far
      metres[j] = metres[i] + Math.hypot(net.x[j] - net.x[i], net.y[j] - net.y[i], net.z[j] - net.z[i]);
      (buckets[Math.floor(far)] ??= []).push(j)
    }
  }
  return field
}

/** How far it still is from a point to a goal, along the roads: for whoever chooses. */
export function farTo(w: World, at: V3, goal: V3): number {
  const straight = Math.hypot(goal[0] - at[0], goal[2] - at[2])
  const i = nearest(netOf(w), at[0], at[1], at[2], LOST)
  return i < 0 || straight < 30 ? straight : Math.max(straight, fieldTo(w, goal).cost[i])
}
/** The way there for whoever reads a number and follows an arrow: metres as one rolls them, and the point to look at, `ahead` metres on. Both begin at the same point of the same road: whichever is best for
 * him, and not the nearest, for out on a meadow that is now this one and now that one, and the number had jumped from 395 to 260 and back. They had been worked out apart from each other: round the loop
 * behind the fort the arrow said straight on, and the number climbed from 620 to 720 ("I feel sent wrong", a stranger, 2026-12-31). A metre beside the roads counts for more than one on them; and
 * one has to be able to roll to where it begins. `last`: where it began before, for two that are as good. */
const BESIDE = 2.4, STAYS = 12, TRIES = 6
export interface Way { to: V3; metres: number; from: number }
export function wayTo(w: World, at: V3, goal: V3, ahead: number, last = -1): Way {
  const net = netOf(w), straight_ = Math.hypot(goal[0] - at[0], goal[2] - at[2]), { cost, metres } = fieldTo(w, goal), r = Math.ceil(LOST / CELL)
  if (straight_ < Math.max(30, ahead * 1.6)) return { to: goal, metres: straight_, from: -1 }
  const all: { i: number; far: number; off: number }[] = []
  let near = { i: -1, far: Infinity, off: Infinity }
  for (let cx = -r; cx <= r; cx++) for (let cz = -r; cz <= r; cz++) for (const i of net.cells.get(key(at[0] + cx * CELL, at[2] + cz * CELL)) ?? []) {
    const off = Math.hypot((net.x[i] - at[0]) * BESIDE, (net.y[i] - at[1]) * 2, (net.z[i] - at[2]) * BESIDE), one = { i, off, far: metres[i] + off }
    if (one.far === Infinity || off > LOST * BESIDE) continue
    all.push(one)
    if (off < near.off) near = one
  }
  if (near.i < 0) return { to: goal, metres: straight_, from: -1 }
  // The best few, no two of them from the same stretch: the first to which one can roll.
  const worth = (o: { i: number; far: number }): number => o.far - (last >= 0 && Math.hypot(net.x[o.i] - net.x[last], net.z[o.i] - net.z[last]) < 14 ? STAYS : 0), tried: number[] = []
  let best = near
  for (const o of all.sort((a, b) => worth(a) - worth(b))) {
    if (worth(o) >= worth(near) || tried.length === TRIES) break
    if (tried.some((j) => Math.hypot(net.x[o.i] - net.x[j], net.z[o.i] - net.z[j]) < 9)) continue
    tried.push(o.i)
    if (!rolls(w, at, [net.x[o.i], net.y[o.i], net.z[o.i]])) continue
    best = o
    break
  }
  return { to: along(w, net, cost, best.i, at, goal, ahead), metres: Math.max(straight_, best.far), from: best.i }
}
/** How far it is from each point of the net to a goal. */
export const metresFrom = (w: World, goal: V3): Float32Array => fieldTo(w, goal).metres
export const metresTo = (w: World, at: V3, goal: V3): number => wayTo(w, at, goal, 0).metres
/** Can one roll straight there: ground all the way, nothing in between, no water? */
export function rolls(w: World, from: V3, to: V3): boolean {
  const d = Math.hypot(to[0] - from[0], to[2] - from[2]), n = Math.ceil(d / 4)
  let y = from[1]
  for (let i = 1; i < n; i++) {
    const u = i / n, x = from[0] + (to[0] - from[0]) * u, z = from[2] + (to[2] - from[2]) * u, g = w.solid.under(x, y + 2.4, z), water = waterAt(w, x, z)
    if (!g || Math.abs(g.y - y) > 2.2 || (water !== null && water > g.y + 0.3)) return false
    y = g.y
  }
  const u = Math.max(0, 1 - 6 / d)
  return !w.solid.ray([from[0], from[1] + 2, from[2]], [from[0] + (to[0] - from[0]) * u, from[1] + 2 + (to[1] - from[1]) * u, from[2] + (to[2] - from[2]) * u])
}

/** Whether he rolls straight there and nothing solid is in between: at the height of his axle, on both sides of him. */
function straight(w: World, at: V3, to: V3): boolean {
  const far = Math.hypot(to[0] - at[0], to[2] - at[2]) || 1
  const [x, z] = [((at[2] - to[2]) / far) * HALF, ((to[0] - at[0]) / far) * HALF]
  return [-1, 1].every((k) => !w.solid.ray([at[0] + x * k, at[1] + 1.3, at[2] + z * k], [to[0] + x * k, to[1] + 1.3, to[2] + z * k]))
}
const HALF = 0.8

/**
 * The point to look at from here on the way to a goal: `ahead` metres on along the shortest road, or the goal itself once it
 * is near. Whoever points at it turns in time before a crossing; but nobody points through a wall: then nearer, round its corner.
 */
export function onTheWay(w: World, at: V3, goal: V3, ahead = 14): V3 {
  const net = netOf(w)
  if (Math.hypot(goal[0] - at[0], goal[2] - at[2]) < ahead * 1.6) return goal
  let i = nearest(net, at[0], at[1], at[2], LOST)
  const { cost: d } = fieldTo(w, goal)
  if (i < 0 || d[i] === Infinity) return goal
  return along(w, net, d, i, at, goal, ahead)
}
/** From point `i` of the net on, by what each of them costs. */
function along(w: World, net: Net, d: Float32Array, i: number, at: V3, goal: V3, ahead: number): V3 {
  if (Math.hypot(net.x[i] - at[0], net.z[i] - at[2]) > ahead) return [net.x[i], net.y[i], net.z[i]]
  const way: V3[] = []
  for (let gone = 0; gone < ahead;) {
    let [best, step] = [-1, 0]
    for (let k = net.from[i]; k < net.from[i + 1]; k++) {
      const j = net.to[k]
      if (d[j] < d[i] && (best < 0 || d[j] + net.cost[k] < d[best] + step)) [best, step] = [j, net.cost[k]]
    }
    if (best < 0) return goal
    i = best
    gone += Math.max(0.2, step)
    way.push([net.x[i], net.y[i], net.z[i]])
  }
  for (let k = way.length - 1; k > 0; k--) if (Math.hypot(way[k][0] - at[0], way[k][2] - at[2]) < 5 || straight(w, at, way[k])) return way[k]
  return way[0]
}
