// Where everything on the beach is: lines and points in the map's own metres. x east, z south, so the sea is at the small z.

import type { Road } from '../../types'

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
const BOARDS: readonly Point[] = [[0, -205], [-1, -211], [-2.1, -217.2], [-5.2, -222.6], [-10, -226.6], [-15.5, -229], [-29, -231.5], [-44, -234.5], [-57, -240.5], [-66, -250], [-69.5, -259]]
const WATER: readonly Point[] = [[-66.5, -267.5], [-58, -271.8], [-48, -270], [-39, -265.5], [-30, -258], [-20, -248.6], [-10.5, -240.4], [-3, -237.3], [4, -239], [8.6, -244]]
const PIER: readonly Point[] = [[10, -250.5], [10, -256], [10, -264], [10, -284], [10, -304], [10, -319]]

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
      let best = Infinity, s = 0, off = 0
      // Asked for each point of the beach: most pieces are farther than the nearest so far, and that is seen without a root.
      for (let i = 1; i < fine.length; i++) {
        const a = fine[i - 1]!, b = fine[i]!
        const dx = b.x - a.x, dz = b.z - a.z
        const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)))
        const px = x - a.x - dx * u, pz = z - a.z - dz * u
        if (px * px + pz * pz > best * best * 1.000001) continue
        const d = Math.hypot(px, pz)
        if (d < best) {
          best = d
          s = a.s + (b.s - a.s) * u
          off = Math.sign(dx * pz - dz * px) * d
        }
      }
      return { s, off }
    },
  }
}

/** His way beside the row, all of it. */
export const WAY: Track = track([...BOARDS, ...WATER, ...PIER])
/** How far along it the boards begin and end, the pier begins, its deck and its platform. */
const along = (x: number, z: number): number => WAY.near(x, z).s
export const ON = { boards: along(-2, -215), sand: along(-67.3, -252), foot: along(10, -254), deck: along(10, -264), platform: along(10, -309) }

/** The pier: a ramp, a deck with a rail to the east, a platform. */
export const DOCK = { x: 10, foot: -249.5, low: 0.6, rails: -262, top: -264, deck: -309, end: -321, y: 3.2, half: 2, wide: 5, rail: 1 } as const
/** Half its width at this z: at the foot it is a funnel. */
export const wideAt = (z: number): number => (z < DOCK.deck ? DOCK.wide : z < -261 ? DOCK.half : DOCK.half + 3.3 * Math.sin((Math.min(1, (z + 261) / 9) * Math.PI) / 2))
/** The planks of it that are not there. */
export const HOLES: readonly (readonly [from: number, to: number])[] = [[-271, -274], [-284, -289], [-301, -309]]
/** How high the pier is at this z; null beside it. */
export function dockY(z: number): number | null {
  if (z > DOCK.foot || z < DOCK.end) return null
  return z > DOCK.top ? DOCK.low + (DOCK.y - DOCK.low) * ((DOCK.foot - z) / (DOCK.foot - DOCK.top)) : DOCK.y
}

/** The rock the giant stands on, and its foot. */
export const ROCK = { x: 10, z: -327, r: 9.5, y: 2.5 } as const
export const HILL = { x: -80, z: -287, r: 21, y: 8.5 } as const
/** Grandma's, on the hill. */
export const CHAIR = { x: -82.5, z: -291, yaw: (28 * Math.PI) / 180 } as const
export const PALM = { x: -34, z: -206, r: 7 } as const

/** The way up, round by the west: the row has the other side. */
export const UP: Road = {
  id: 'coast-up', wide: 3, steep: 14, dish: 0.06, bridge: false, paint: { floor: 'dirt', tint: [0.93, 0.8, 0.55] },
  points: [[-70.5, 1.0, -256], [-78, 2.2, -262], [-87, 3.9, -267], [-92.5, 5.6, -275.5], [-92.5, 7.2, -284], [-87.5, 8.4, -289.5]],
}
