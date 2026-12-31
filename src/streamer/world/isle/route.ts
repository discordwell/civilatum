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
/** The same in metres as one rolls them: for whoever reads it. By whichever road is best for him, and not by the nearest: out on a meadow that is now this one and now that one, and the
 * number had jumped from 395 to 260 and back. A metre beside the roads counts for more than one on them: else it took a short cut nobody points out, and grew with every metre he went on by the road. */
const BESIDE = 2.4
export function metresTo(w: World, at: V3, goal: V3): number {
  const net = netOf(w), straight = Math.hypot(goal[0] - at[0], goal[2] - at[2]), { metres } = fieldTo(w, goal), r = Math.ceil(LOST / CELL)
  let best = Infinity
  if (straight >= 30) for (let cx = -r; cx <= r; cx++) for (let cz = -r; cz <= r; cz++) for (const i of net.cells.get(key(at[0] + cx * CELL, at[2] + cz * CELL)) ?? [])
    best = Math.min(best, metres[i] + Math.hypot((net.x[i] - at[0]) * BESIDE, (net.y[i] - at[1]) * 2, (net.z[i] - at[2]) * BESIDE))
  return best === Infinity ? straight : Math.max(straight, best)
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
