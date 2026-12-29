import type { Road } from '../../types'

// A line over the map, measured along itself: the river, the way one drifts, the trail.

export interface Track {
  long: number
  /** The point `d` metres along, `u` metres to its right, and the way it goes there. */
  at(d: number, u?: number): { x: number; z: number; yaw: number }
  /** How far along the nearest point of it is, and how many metres to its right one stands; `u` is Infinity when it is farther than `within`. */
  near(x: number, z: number, within?: number): { d: number; u: number }
}

/** A soft curve through the points. */
export function track(points: readonly (readonly [number, number])[], step = 2): Track {
  const get = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))]!
  const p: [number, number][] = []
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
    const parts = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step))
    for (let k = 0; k < parts; k++) {
      const t = k / parts
      const at = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t
        + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)
      p.push([at(0), at(1)])
    }
  }
  p.push([...get(points.length - 1)] as [number, number])
  const far = [0]
  for (let i = 1; i < p.length; i++) far.push(far[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]))
  const long = far[far.length - 1]!
  // Ten pieces of it at a time have a box round them: most of a map is nowhere near.
  const boxes: [from: number, to: number, x0: number, z0: number, x1: number, z1: number][] = []
  for (let i = 1; i < p.length; i += 10) {
    const some = p.slice(i - 1, i + 10)
    const [xs, zs] = [some.map((q) => q[0]), some.map((q) => q[1])]
    boxes.push([i, Math.min(p.length - 1, i + 9), Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)])
  }
  const way = (i: number): [number, number] => {
    const [a, b] = [p[Math.max(0, i - 1)]!, p[Math.min(p.length - 1, i + 1)]!]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  }
  return {
    long,
    at(d, u = 0) {
      let [low, high] = [0, p.length - 1]
      while (high - low > 1) {
        const mid = (low + high) >> 1
        if (far[mid]! <= d) low = mid
        else high = mid
      }
      const k = (d - far[low]!) / (far[high]! - far[low]!)
      const [t0, t1] = [way(low), way(high)]
      const s = Math.max(0, Math.min(1, k))
      const [tx, tz] = [t0[0] + (t1[0] - t0[0]) * s, t0[1] + (t1[1] - t0[1]) * s]
      return { x: p[low]![0] + (p[high]![0] - p[low]![0]) * k - tz * u, z: p[low]![1] + (p[high]![1] - p[low]![1]) * k + tx * u, yaw: Math.atan2(-tz, tx) }
    },
    near(x, z, within = Infinity) {
      let [best, d, u] = [within * within, 0, Infinity]
      for (const [from, to, x0, z0, x1, z1] of boxes) {
        const [bx, bz] = [Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)]
        if (bx * bx + bz * bz >= best) continue
        for (let i = from; i <= to; i++) {
          const [a, b] = [p[i - 1]!, p[i]!]
          const [dx, dz] = [b[0] - a[0], b[1] - a[1]]
          const l = dx * dx + dz * dz
          const k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l))
          const [ox, oz] = [x - a[0] - dx * k, z - a[1] - dz * k]
          const off = ox * ox + oz * oz
          if (off >= best) continue
          best = off
          d = far[i - 1]! + Math.sqrt(l) * k
          u = Math.sign(dx * oz - dz * ox) * Math.sqrt(off)
        }
      }
      return { d, u }
    },
  }
}

/** The points of a road with the height the land has under each of them: then nothing smooths its crests away. */
export const over = (t: Track, from: number, to: number, y: (x: number, z: number) => number, every = 4): Road['points'] =>
  Array.from({ length: Math.round((to - from) / every) + 1 }, (_, i) => {
    const { x, z } = t.at(from + i * every)
    return [x, y(x, z), z] as const
  })
