// Where everything on the beach is: lines and points in the map's own metres. x east, z south, so the sea is at the small z.

/** The line between sand and sea. */
export const shoreZ = (x: number): number => -264 - 18 * (x / 85) ** 2

/** The sand and the bed of the sea, without dunes, hill and rock. */
export function beachAt(x: number, z: number): number {
  const d = z - shoreZ(x)
  if (d < 0) return Math.max(-6, d * 0.1)
  return d < 40 ? d * 0.045 : 1.8 + (1 - Math.exp(-(d - 40) * 0.03)) * 0.7
}

type Point = readonly [x: number, z: number]

/** From the end of the road: over the boards, along the water, and round to the pier. He rolls here. */
const BOARDS: readonly Point[] = [[0, -207], [-1.2, -215], [-5.5, -222.5], [-15, -227.5], [-29, -230], [-44, -233.5], [-57, -240], [-66, -250], [-69, -261]]
const WATER: readonly Point[] = [[-63.5, -270.5], [-52, -270], [-38, -266.5], [-24, -260.5], [-12, -252.5], [-2.5, -245], [5, -242.8], [9.6, -247.5]]
const PIER: readonly Point[] = [[10, -254], [10, -264], [10, -284], [10, -304], [10, -319]]

export interface Track {
  long: number
  /** Where one is after `s` metres, and which way it goes there. */
  at(s: number): { x: number; z: number; yaw: number }
  /** How far along a point is, and how far beside it: to the right is more. */
  near(x: number, z: number): { s: number; off: number }
}

/** A soft line through points, measured in metres. */
export function track(points: readonly Point[]): Track {
  const fine: { x: number; z: number; s: number }[] = []
  const get = (i: number): Point => points[Math.max(0, Math.min(points.length - 1, i))]!
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
    for (let k = 0; k < 24; k++) {
      const t = k / 24
      const on = (j: 0 | 1): number => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t
        + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)
      fine.push({ x: on(0), z: on(1), s: 0 })
    }
  }
  const [lx, lz] = get(points.length - 1)
  fine.push({ x: lx, z: lz, s: 0 })
  for (let i = 1; i < fine.length; i++) fine[i]!.s = fine[i - 1]!.s + Math.hypot(fine[i]!.x - fine[i - 1]!.x, fine[i]!.z - fine[i - 1]!.z)
  const long = fine.at(-1)!.s
  return {
    long,
    at(s) {
      let [lo, hi] = [0, fine.length - 1]
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1
        if (fine[mid]!.s <= s) lo = mid
        else hi = mid
      }
      const [a, b] = [fine[lo]!, fine[hi]!]
      const u = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s || 1)))
      const [p, q] = [fine[Math.max(0, lo - 1)]!, fine[Math.min(fine.length - 1, hi + 1)]!]
      return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, yaw: Math.atan2(-(q.z - p.z), q.x - p.x) }
    },
    near(x, z) {
      let best = { d: Infinity, s: 0, off: 0 }
      for (let i = 1; i < fine.length; i++) {
        const [a, b] = [fine[i - 1]!, fine[i]!]
        const [dx, dz] = [b.x - a.x, b.z - a.z]
        const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)))
        const [px, pz] = [x - a.x - dx * u, z - a.z - dz * u]
        const d = Math.hypot(px, pz)
        if (d < best.d) best = { d, s: a.s + (b.s - a.s) * u, off: Math.sign(dx * pz - dz * px) * d }
      }
      return { s: best.s, off: best.off }
    },
  }
}

/** His way beside the row, all of it. */
export const WAY: Track = track([...BOARDS, ...WATER, ...PIER])
/** How far along it the boards begin and end, the pier begins, its deck and its platform. */
const along = (x: number, z: number): number => WAY.near(x, z).s
export const ON = { boards: along(-1.2, -215), sand: along(-69, -261), foot: along(10, -254), deck: along(10, -264), platform: along(10, -309) }

/** The pier: a ramp, a deck with a rail to the east, a platform. */
export const DOCK = { x: 10, foot: -252, top: -264, deck: -309, end: -321, y: 3.2, half: 2, wide: 5, rail: 1 } as const
/** The planks of it that are not there. */
export const HOLES: readonly (readonly [from: number, to: number])[] = [[-271, -274], [-284, -289], [-301, -309]]
/** How high the pier is at this z; null beside it. */
export function dockY(z: number): number | null {
  if (z > DOCK.foot || z < DOCK.end) return null
  return z > DOCK.top ? 0.55 + (DOCK.y - 0.55) * ((DOCK.foot - z) / (DOCK.foot - DOCK.top)) : DOCK.y
}

/** The rock the giant stands on, and its foot. */
export const ROCK = { x: 10, z: -327, r: 9.5, y: 2.5 } as const
export const HILL = { x: -80, z: -287, r: 21, y: 8.5 } as const
export const PALM = { x: -34, z: -206, r: 7 } as const
