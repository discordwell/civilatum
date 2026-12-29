import type { MapDef, Paint, RGB, Road, V3, Water } from '../types'
import { PLACES } from '../places'
import { clamp, hills, mix, rise } from './noise'

// The island: its shore, its hills, the river, the Heap's foot, the ring road and the ways in and out. What is special about a
// place is in its own folder, places/<id>/.

const TAU = Math.PI * 2
const deg = (a: number): number => (a * Math.PI) / 180

/** The shore: how far out it is, at so many degrees from the east, going round by the south. `wall` 1 is a cliff, 0 a beach. */
const SHORE: readonly (readonly [at: number, out: number, wall: number])[] = [
  [0, 268, 0.1], [14, 306, 0.2], [30, 332, 0.35], [46, 318, 0.8], [60, 276, 0.9], [74, 300, 0.4], [90, 290, 0.05], [106, 298, 0.05],
  [120, 268, 0], [135, 300, 0.05], [152, 336, 0.2], [167, 322, 0.1], [174, 296, 0], [184, 316, 0.5], [200, 330, 0.9], [218, 334, 1],
  [234, 316, 1], [247, 276, 0.6], [258, 304, 0], [270, 318, 0], [283, 310, 0], [296, 272, 0.2], [308, 306, 0.7], [322, 332, 0.8],
  [338, 316, 0.6], [350, 278, 0.2],
]
const shoreAt = (angle: number): { out: number; wall: number } => {
  const a = ((angle * 360) / TAU + 720) % 360
  const n = SHORE.length
  let i = 0
  while (i < n - 1 && SHORE[i + 1][0] <= a) i++
  const [p, q] = [SHORE[i], SHORE[(i + 1) % n]]
  const u = rise(0, 1, (a - p[0]) / (((q[0] - p[0] + 360) % 360) || 360))
  return { out: mix(p[1], q[1], u), wall: mix(p[2], q[2], u) }
}

/** The river: from under the Heap to the west coast. Its water is level, a hand above the sea. */
const RIVER: readonly (readonly [number, number])[] = [[-66, 14], [-92, 30], [-120, 34], [-148, 46], [-176, 62], [-206, 66], [-236, 54], [-262, 40], [-296, 36], [-340, 42]]
const RIVER_Y = 0.35
const along = (x: number, z: number): { d: number; u: number } => {
  let [d, u] = [Infinity, 0]
  for (let i = 1; i < RIVER.length; i++) {
    const [[ax, az], [bx, bz]] = [RIVER[i - 1], RIVER[i]]
    const t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))
    const far = Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z)
    if (far < d) [d, u] = [far, i - 1 + t]
  }
  return { d: d + hills(x / 9, z / 9, 7) * 1.6, u }
}

/** A place's rocks in the sea: middle, how wide, how high. */
const ROCKS: readonly (readonly [number, number, number, number])[] = [
  [-352, -62, 11, 17], [-338, -84, 7, 9], [338, 14, 13, 8], [352, -8, 7, 12], [146, 322, 20, 2.2], [262, 262, 9, 12], [-120, -338, 9, 6],
]

export function land(x: number, z: number): number {
  const r = Math.hypot(x, z)
  const { out, wall } = shoreAt(Math.atan2(z, x))
  const e = out + hills(x / 34, z / 34, 1) * 9 + hills(x / 11, z / 11, 2) * 2.5 - r
  // Inland: long low hills, flatter near the shore.
  const deep = rise(10, 90, e)
  const inland = 6.2 + (hills(x / 62, z / 62, 3) * 3.4 + hills(x / 27, z / 27, 4) * 1.1) * mix(0.35, 1, deep)
  const beach = e < 0 ? Math.max(-7, e * 0.13) : Math.min(e * 0.09, 1) + rise(8, 58, e) * (inland - 1)
  const cliff = e < 0 ? Math.max(-7, -3 + e * 0.25) : mix(-3, 9.5 + inland * 0.5, rise(-1, 5, e)) * mix(1, inland / (9.5 + inland * 0.5), rise(24, 80, e))
  let y = mix(beach, cliff, rise(0.25, 0.75, wall))
  for (const [rx, rz, wide, high] of ROCKS) {
    const d = Math.hypot(x - rx, z - rz) + hills(x / 5, z / 5, 5) * 2
    if (d < wide * 1.5) y = Math.max(y, mix(-6, high, 1 - rise(wide * 0.55, wide * 1.4, d)))
  }
  const { d, u } = along(x, z)
  if (d < 30 && u > 0) y = mix(Math.min(y, -1.5), y, rise(4.5, 13 + clamp(y - 4) * 6, d))
  return y
}

const grass: RGB = [0.5, 0.78, 0.4]
const fresh: RGB = [0.6, 0.84, 0.42]
const sand: RGB = [0.98, 0.88, 0.64]
const rock: RGB = [0.76, 0.66, 0.66]

function paint(x: number, z: number, y: number, steep: number): Paint {
  if (y < 2.1 + hills(x / 13, z / 13, 6) * 0.5) return { floor: 'sand', tint: sand }
  if (steep > 0.75) return { floor: 'stone', tint: rock }
  const k = hills(x / 38, z / 38, 8) > 0.12 ? 1 : 0
  return { floor: 'grass', tint: k ? fresh : grass }
}

/** The ring road is no perfect circle: it swings out where there is something to go round. */
const ringAt = (a: number): readonly [number, number] => {
  const r = 168 + 7 * Math.sin(deg(a) * 3 + 0.6) + 5 * Math.sin(deg(a) * 5 + 2)
  return [Math.cos(deg(a)) * r, Math.sin(deg(a)) * r]
}
const ring: Road = { id: 'ring', wide: 8, loop: true, points: Array.from({ length: 36 }, (_, i) => ringAt(i * 10)), steep: 9 }
/** The road round the Heap's foot. */
const foot: Road = { id: 'foot', wide: 7, loop: true, points: Array.from({ length: 20 }, (_, i) => {
  const a = deg(i * 18)
  return [Math.cos(a) * 92, Math.sin(a) * 92] as const
}), steep: 8 }
/** From the Heap's foot over the ring into the middle of a place, with a bend on the way. */
const spoke = (id: string, a: number, x: number, z: number, bend: number): Road => {
  const [cx, cz] = [Math.cos(deg(a)), Math.sin(deg(a))]
  return { id, wide: 6, steep: 11, points: [[cx * 92, cz * 92], [cx * 128 - cz * bend, cz * 128 + cx * bend], [...ringAt(a)] as [number, number], [x, z]] }
}
const roads: readonly Road[] = [ring, foot, spoke('to-plate', 90, 0, 190, 9), spoke('to-trail', 153, -190, 98, -12), spoke('to-exit', 218, -176, -138, 10),
  spoke('to-coast', 270, 0, -232, -10), spoke('to-flips', 322, 176, -138, 12), spoke('to-rally', 27, 192, 98, -9)]

const river: Water = {
  id: 'river', y: RIVER_Y, box: [-318, 0, -60, 84],
  inside: (x, z) => x > -312 && along(x, z).d < 15,
  flow(x, z) {
    const { u } = along(x, z)
    const [a, b] = [RIVER[Math.floor(Math.min(u, RIVER.length - 1.01))], RIVER[Math.floor(Math.min(u, RIVER.length - 1.01)) + 1]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [((b[0] - a[0]) / long) * 1.6, ((b[1] - a[1]) / long) * 1.6]
  },
}

const sun: V3 = [-0.5, 0.72, 0.48]
export const island: MapDef = {
  id: 'island', half: 384, sea: 0, land, paint, roads, waters: [river], places: PLACES,
  weather: { top: [0.24, 0.68, 0.96], low: [0.86, 0.95, 0.98], sun, glow: [1.08, 1.02, 0.92], shade: [0.6, 0.62, 0.86], haze: [90, 560], clouds: 0.4, rain: 0 },
  start: { at: [0, 0, 268], yaw: Math.PI / 2 },
}
