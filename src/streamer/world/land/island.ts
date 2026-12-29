import type { MapDef, Paint, RGB, Road, V3, Water } from '../types'
import { PLACES } from '../places'
import { clamp, hills, mix, rise } from './noise'

// The island: its shore, its hills, the river, the Heap's foot, the ring road and the ways in and out. What is special about a
// place is in its own folder, places/<id>/.

const TAU = Math.PI * 2
const deg = (a: number): number => (a * Math.PI) / 180

/** The shore: how far out it is, at so many degrees from the east, going round by the south. `wall` 1 is a cliff, 0 a beach. */
const SHORE: readonly (readonly [at: number, out: number, wall: number])[] = [
  [0, 268, 0.1], [14, 306, 0.2], [30, 332, 0.35], [46, 318, 0.8], [60, 276, 0.9], [74, 306, 0.4], [90, 326, 0.15], [106, 312, 0.05],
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
const RIVER: Line2 = [[-64, 12], [-90, 26], [-118, 32], [-146, 46], [-176, 62], [-206, 66], [-236, 54], [-262, 40], [-296, 36], [-344, 44]]
const RIVER_Y = 0.35
type Line2 = readonly (readonly [number, number])[]
/** How far a point is from the river's middle, and how far down it. */
const along = (x: number, z: number): { d: number; u: number } => {
  let [d, u] = [Infinity, 0]
  for (let i = 1; i < RIVER.length; i++) {
    const [[ax, az], [bx, bz]] = [RIVER[i - 1], RIVER[i]]
    const t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))
    const far = Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z)
    if (far < d) [d, u] = [far, i - 1 + t]
  }
  return { d: d + hills(x / 9, z / 9, 7) * 1.4, u }
}
const nearRiver = (x: number, z: number): boolean => x < -40 && z > -30 && z < 110

/** The pond between the ways to the lot and to the race track. */
const POND = { x: 128, z: -14, r: 19, y: 4.4 }
const pondAt = (x: number, z: number): number =>
  Math.hypot((x - POND.x) * 0.8, z - POND.z) + hills(x / 8, z / 8, 9) * 3

/** Rocks in the sea: middle, how wide, how high. The flat one is a sandbank. */
const ROCKS: readonly Hump[] = [
  [-356, -40, 13, 19], [-338, -66, 7, 9], [344, 24, 12, 8], [356, 2, 7, 13], [150, 330, 19, 2.4], [268, 268, 9, 12], [-112, -344, 9, 6],
]
/** Hills one can roll up, where nothing else is: middle, how wide, how much higher. */
const MOUNDS: readonly Hump[] = [
  [72, 116, 24, 6], [-66, 118, 30, 3.5], [-112, -36, 26, 5], [-62, -118, 24, 8], [64, -122, 26, 4.5], [118, 58, 18, -2],
  [150, 236, 46, 9], [-272, -34, 40, 7], [-120, 232, 30, 3], [118, -236, 34, 4], [-108, -232, 30, 6], [250, -36, 34, 5],
]
type Hump = readonly [x: number, z: number, wide: number, high: number]

/** How far inland a point is, in metres; below 0 it is in the sea. And the shore's wall there. */
function shore(x: number, z: number): { e: number; wall: number } {
  const { out, wall } = shoreAt(Math.atan2(z, x))
  return { e: out + hills(x / 34, z / 34, 1) * 9 + hills(x / 11, z / 11, 2) * 2.5 - Math.hypot(x, z), wall }
}

export function land(x: number, z: number): number {
  const { e, wall } = shore(x, z)
  if (e < -60) {
    const rock = rocks(x, z)
    return Math.max(-7, rock)
  }
  // Inland: long low hills, flatter near the shore.
  let more = 0
  for (const [mx, mz, wide, high] of MOUNDS) {
    const d = ((x - mx) ** 2 + (z - mz) ** 2) / (wide * wide)
    if (d < 4) more += high * (1 - rise(0, 2, Math.sqrt(d)))
  }
  const inland = 6 + more + (hills(x / 62, z / 62, 3) * 3.2 + hills(x / 27, z / 27, 4) * 1) * mix(0.3, 1, rise(10, 90, e))
  const beach = e < 0 ? Math.max(-7, e * 0.13) : Math.min(e * 0.09, 1) + rise(8, 58, e) * (inland - 1)
  // A wall of rock, a green lip on it a little higher than the land behind.
  const lip = inland + 5
  const cliff = e < 0 ? Math.max(-7, -3 + e * 0.25) : mix(-3, lip, rise(-1, 5, e)) - (lip - inland) * rise(16, 74, e)
  let y = mix(beach, cliff, rise(0.25, 0.75, wall))
  if (e < 20) y = Math.max(y, rocks(x, z))
  if (nearRiver(x, z)) {
    const { d } = along(x, z)
    if (d < 34) y = mix(Math.min(y, -2.4), y, rise(3.5, 12 + clamp(y - 4, 0, 4) * 3.5, d))
  }
  const pond = pondAt(x, z)
  if (pond < POND.r * 1.9) y = mix(POND.y - 2.4, y, rise(POND.r * 0.5, POND.r * 1.8, pond))
  return y
}

function rocks(x: number, z: number): number {
  let y = -7
  for (const [rx, rz, wide, high] of ROCKS) {
    if (Math.abs(x - rx) > wide * 2 || Math.abs(z - rz) > wide * 2) continue
    const d = Math.hypot(x - rx, z - rz) + hills(x / 5, z / 5, 5) * 2
    y = Math.max(y, mix(-7, high, 1 - rise(wide * 0.55, wide * 1.4, d)))
  }
  return y
}

const sand: RGB = [1, 0.89, 0.66]
const rock: RGB = [0.8, 0.69, 0.68]
/** The grass is not the same all round: at so many degrees from the east, by the south. */
const GRASS: readonly (readonly [at: number, tint: RGB])[] = [
  [0, [0.55, 0.81, 0.42]], [60, [0.62, 0.85, 0.42]], [100, [0.68, 0.84, 0.4]], [132, [0.95, 0.79, 0.36]], [166, [0.96, 0.78, 0.35]], [188, [0.63, 0.81, 0.4]],
  [212, [0.78, 0.76, 0.42]], [236, [0.7, 0.76, 0.42]], [262, [0.5, 0.8, 0.46]], [296, [0.38, 0.73, 0.44]], [330, [0.47, 0.77, 0.47]], [360, [0.55, 0.81, 0.42]],
]
function grassAt(x: number, z: number): RGB {
  const a = (((Math.atan2(z, x) * 360) / TAU + hills(x / 24, z / 24, 10) * 9 + 360) % 360 + 360) % 360
  let i = 1
  while (GRASS[i][0] < a) i++
  const [[p, c], [q, d]] = [GRASS[i - 1], GRASS[i]]
  const u = rise(0.25, 0.75, (a - p) / (q - p))
  // Broad strokes, one a little lighter than the other.
  const k = hills(x / 31, z / 31, 8) > 0.1 ? 1.05 : 0.98
  return [mix(c[0], d[0], u) * k, mix(c[1], d[1], u) * k, mix(c[2], d[2], u) * k]
}

function paint(x: number, z: number, y: number, steep: number): Paint {
  if (steep > 0.85) return { floor: 'stone', tint: rock }
  if (y < 1.9 + hills(x / 13, z / 13, 6) * 0.5) return { floor: 'sand', tint: sand }
  if (pondAt(x, z) < POND.r + 2) return { floor: 'sand', tint: sand }
  return { floor: 'grass', tint: grassAt(x, z) }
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
  return [Math.cos(a) * 93, Math.sin(a) * 93] as const
}), steep: 8 }
/** From the Heap's foot over the ring to where a place begins, with a bend on the way. */
const spoke = (id: string, a: number, x: number, z: number, bend: number): Road => {
  const [cx, cz] = [Math.cos(deg(a)), Math.sin(deg(a))]
  return { id, wide: 6.4, steep: 10, points: [[cx * 93, cz * 93], [cx * 128 - cz * bend, cz * 128 + cx * bend], [...ringAt(a)] as [number, number], [x, z]] }
}
const roads: readonly Road[] = [ring, foot, spoke('to-plate', 90, 0, 208, 9), spoke('to-trail', 153, -178, 91, -12), spoke('to-exit', 218, -160, -126, 10),
  spoke('to-coast', 270, 0, -206, -10), spoke('to-flips', 322, 162, -127, 12), spoke('to-rally', 27, 180, 92, -9)]

const waters: readonly Water[] = [{
  id: 'river', y: RIVER_Y, box: [-330, -6, -54, 92],
  inside: (x, z) => x > -322 && along(x, z).d < 16,
  flow(x, z) {
    const { u } = along(x, z)
    const i = Math.floor(Math.min(u, RIVER.length - 1.01))
    const [a, b] = [RIVER[i], RIVER[i + 1]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [((b[0] - a[0]) / long) * 1.6, ((b[1] - a[1]) / long) * 1.6]
  },
}, { id: 'pond', y: POND.y, box: [88, -46, 170, 18], inside: (x, z) => pondAt(x, z) < POND.r * 1.5 }]

const sun: V3 = [-0.5, 0.72, 0.48]
export const island: MapDef = {
  id: 'island', half: 384, sea: 0, land, paint, roads, waters, places: PLACES,
  weather: { top: [0.24, 0.68, 0.96], low: [0.86, 0.95, 0.98], sun, glow: [1.08, 1.02, 0.92], shade: [0.6, 0.62, 0.86], haze: [90, 560], clouds: 0.4, rain: 0 },
  start: { at: [0, 0, 236], yaw: Math.PI / 2 },
}
