import type { V3, World } from '../types'

// The roads as a net: how far it is from anywhere to a point, and which way one has to go. Passengers point along it, the
// autopilot and the old car follow it.

/** Points of two roads nearer than this are one crossing. */
const MEET = 4.5
/** Farther than this from any road one goes straight there. */
const LOST = 60

interface Net { x: Float32Array; y: Float32Array; z: Float32Array; n: number; from: Int32Array; to: Int32Array; cost: Float32Array; cells: Map<number, number[]> }
const CELL = 12
const key = (x: number, z: number): number => Math.floor(x / CELL) * 1024 + Math.floor(z / CELL)

const nets = new WeakMap<World, Net>()
export function netOf(w: World): Net {
  const old = nets.get(w)
  if (old) return old
  const roads = [...(w.map.roads ?? []), ...w.map.places.flatMap((p) => p.roads ?? [])].map((r) => w.ways[r.id]).filter(Boolean)
  const at: V3[] = []
  const links: [number, number, number][] = []
  const cells = new Map<number, number[]>()
  const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  for (const road of roads) {
    const first = at.length
    for (const p of road.points) {
      const i = at.length
      for (let cx = -1; cx <= 1; cx++) for (let cz = -1; cz <= 1; cz++)
        for (const j of cells.get(key(p[0] + cx * CELL, p[2] + cz * CELL)) ?? [])
          if (j < first && far(at[j], p) < MEET) links.push([i, j, far(at[j], p)])
      if (i > first) links.push([i, i - 1, far(at[i - 1], p)])
      at.push(p)
    }
    for (let i = first; i < at.length; i++) {
      const k = key(at[i][0], at[i][2])
      const cell = cells.get(k)
      if (cell) cell.push(i)
      else cells.set(k, [i])
    }
  }
  const n = at.length
  const from = new Int32Array(n + 1)
  for (const [a, b] of links) {
    from[a + 1]++
    from[b + 1]++
  }
  for (let i = 0; i < n; i++) from[i + 1] += from[i]
  const next = from.slice()
  const [to, cost] = [new Int32Array(links.length * 2), new Float32Array(links.length * 2)]
  for (const [a, b, c] of links) {
    to[next[a]] = b
    cost[next[a]++] = c
    to[next[b]] = a
    cost[next[b]++] = c
  }
  const net: Net = { n, from, to, cost, cells, x: Float32Array.from(at, (p) => p[0]), y: Float32Array.from(at, (p) => p[1]), z: Float32Array.from(at, (p) => p[2]) }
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

const fields = new WeakMap<World, Map<string, Float32Array>>()
/** Metres along the roads from each point of the net to a goal. */
function fieldTo(w: World, goal: V3): Float32Array {
  let all = fields.get(w)
  if (!all) fields.set(w, all = new Map())
  const name = `${Math.round(goal[0])} ${Math.round(goal[2])}`
  let d = all.get(name)
  if (d) return d
  const net = netOf(w)
  d = new Float32Array(net.n).fill(Infinity)
  all.set(name, d)
  const start = nearest(net, goal[0], goal[1], goal[2], 160)
  if (start < 0) return d
  d[start] = Math.hypot(net.x[start] - goal[0], net.z[start] - goal[2])
  // The net has few thousand points and short edges: buckets of a metre are quicker than a heap, and shorter to write.
  const buckets: number[][] = [];
  (buckets[Math.floor(d[start])] = [start])
  for (let b = 0; b < buckets.length; b++) for (const i of buckets[b] ?? []) {
    if (Math.floor(d[i]) !== b) continue
    for (let k = net.from[i]; k < net.from[i + 1]; k++) {
      const [j, far] = [net.to[k], d[i] + net.cost[k]]
      if (far >= d[j]) continue
      d[j] = far;
      (buckets[Math.floor(far)] ??= []).push(j)
    }
  }
  return d
}

/** How far it still is from a point to a goal, along the roads. */
export function farTo(w: World, at: V3, goal: V3): number {
  const straight = Math.hypot(goal[0] - at[0], goal[2] - at[2])
  const i = nearest(netOf(w), at[0], at[1], at[2], LOST)
  return i < 0 || straight < 30 ? straight : Math.max(straight, fieldTo(w, goal)[i])
}

/**
 * The point to look at from here on the way to a goal: `ahead` metres on along the shortest road, or the goal itself once it
 * is near. Whoever points at it turns in time before a crossing.
 */
export function onTheWay(w: World, at: V3, goal: V3, ahead = 14): V3 {
  const net = netOf(w)
  if (Math.hypot(goal[0] - at[0], goal[2] - at[2]) < ahead * 1.6) return goal
  let i = nearest(net, at[0], at[1], at[2], LOST)
  const d = fieldTo(w, goal)
  if (i < 0 || d[i] === Infinity) return goal
  if (Math.hypot(net.x[i] - at[0], net.z[i] - at[2]) > ahead) return [net.x[i], net.y[i], net.z[i]]
  for (let gone = 0; gone < ahead;) {
    let [best, step] = [-1, 0]
    for (let k = net.from[i]; k < net.from[i + 1]; k++) {
      const j = net.to[k]
      if (d[j] < d[i] && (best < 0 || d[j] + net.cost[k] < d[best] + step)) [best, step] = [j, net.cost[k]]
    }
    if (best < 0) return goal
    i = best
    gone += Math.max(0.2, step)
  }
  return [net.x[i], net.y[i], net.z[i]]
}
