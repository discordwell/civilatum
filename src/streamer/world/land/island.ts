import type { MapDef, Paint, RGB, V3 } from '../types'
import { PLACES } from '../places'
import { grow } from './nature'
import { around, blots, hills, mix, rise } from './noise'
import { byPond, WATERS, wetted } from './river'
import { rocks, shore } from './shore'
import { FOOT, ROADS } from './ways'
import { inside } from './where'

// The island. Its shore is in shore.ts, its waters in river.ts, its roads in ways.ts; what is special about a place is in its
// own folder, places/<id>/.

const TAU = Math.PI * 2
const degrees = (x: number, z: number): number => ((Math.atan2(z, x) * 360) / TAU + 360) % 360

/** How high the country lies, at so many degrees from the east, by the south: at the ring road, and out where the places are. */
const HIGH: readonly (readonly [at: number, ring: number, out: number])[] = [
  [0, 6.5, 8], [10, 5, 6], [23, 7, 6], [37, 7, 6], [51, 6, 8], [64, 5, 9], [77, 4, 5], [90, 4, 3.7], [104, 4, 3.7], [117, 5, 4], [130, 6, 5], [143, 7, 6],
  [156, 8, 6], [170, 7, 6], [183, 10, 7], [197, 13, 11], [211, 14, 12], [224, 12, 12], [237, 10, 10], [250, 7, 6], [263, 5, 5], [277, 5, 5], [290, 5, 5],
  [303, 7, 7], [316, 8, 8], [330, 12, 9], [343, 13, 9],
]
const high = around(HIGH)
/** Hills one can roll up, where nothing else is: middle, how wide, how much higher. */
const MOUNDS: readonly (readonly [x: number, z: number, wide: number, high: number])[] = [
  [70, 122, 22, 3.5], [-62, 124, 26, 2.5], [-64, -124, 24, 5], [66, -124, 26, 5], [122, 52, 18, 2.5], [-118, -62, 22, 5],
  [164, 246, 42, 4], [-126, 226, 34, 3.5], [116, -232, 26, 5], [-116, -238, 24, 5], [236, -34, 34, 6], [-250, -18, 34, 5],
]

/** The land without its shore, and without what a place makes of it. */
function inland(x: number, z: number, e: number): number {
  const a = (Math.atan2(z, x) * 180) / Math.PI
  const r = Math.hypot(x, z)
  const [ring, out] = [high(a, 0), high(a, 1)]
  let y = r < 170 ? mix(7, ring, rise(FOOT + 4, 162, r)) : mix(ring, out, rise(172, 206, r))
  for (let i = 0; i < MOUNDS.length; i++) {
    const m = MOUNDS[i]
    const d = ((x - m[0]) * (x - m[0]) + (z - m[1]) * (z - m[1])) / (m[2] * m[2])
    if (d < 4) y += m[3] * (1 - rise(0, 2, Math.sqrt(d)))
  }
  return y + (hills(x / 52, z / 52, 3) * 1.7 + hills(x / 21, z / 21, 4) * 0.6) * rise(8, 60, e) * rise(90, 112, r)
}

export function land(x: number, z: number): number {
  const { e, wall } = shore(x, z)
  if (e < -60) return rocks(x, z)
  const y0 = inland(x, z, e)
  // Dry sand, then grass; or a wall of rock with a green lip on it.
  const beach = e < 0 ? Math.max(-7, e * 0.12) : Math.min(e * 0.08, 1.1) + rise(9, 46, e) * (y0 - 1.1)
  const cliff = e < 0 ? Math.max(-7, -3 + e * 0.25) : mix(-3, y0 + 1.6, rise(-2, 6.5, e)) - 1.6 * rise(9, 40, e)
  const y = mix(beach, cliff, rise(0.25, 0.75, wall))
  return wetted(x, z, e < 20 ? Math.max(y, rocks(x, z)) : y)
}

const sand: RGB = [1, 0.89, 0.66]
const rock: RGB = [0.8, 0.69, 0.68]
/** The grass is not the same all round: at so many degrees from the east, by the south. */
const GRASS: readonly (readonly [at: number, tint: RGB])[] = [
  [0, [0.45, 0.79, 0.4]], [40, [0.49, 0.81, 0.36]], [100, [0.56, 0.82, 0.36]], [128, [0.8, 0.8, 0.36]], [150, [0.96, 0.78, 0.36]], [166, [0.96, 0.79, 0.37]], [184, [0.62, 0.8, 0.38]],
  [206, [0.72, 0.76, 0.4]], [232, [0.68, 0.75, 0.42]], [262, [0.47, 0.78, 0.44]], [296, [0.33, 0.7, 0.42]], [330, [0.41, 0.75, 0.45]], [360, [0.45, 0.79, 0.4]],
]
function grassAt(x: number, z: number): RGB {
  const a = (degrees(x, z) + hills(x / 24, z / 24, 10) * 9 + 360) % 360
  let i = 1
  while (GRASS[i][0] < a) i++
  const [[p, c], [q, d]] = [GRASS[i - 1], GRASS[i]]
  const u = rise(0.25, 0.75, (a - p) / (q - p))
  // Broad strokes, one a little lighter than the other.
  const k = blots(x / 27, z / 27, 8) > 0.08 ? 1.06 : 0.98
  return [mix(c[0], d[0], u) * k, mix(c[1], d[1], u) * k, mix(c[2], d[2], u) * k]
}

function paint(x: number, z: number, y: number, steep: number): Paint {
  const { e, wall } = shore(x, z)
  // A cliff is rock from the waves up to a green lip, along the shore as it is drawn: how steep the land's squares are makes teeth of it.
  if (wall > 0.55 && e < 30) {
    if (y > -1.5 && e < 5.7 + hills(x / 4, z / 4, 7) * 0.9 + hills(x / 1.7, z / 1.7, 9) * 0.35) return { floor: 'stone', tint: rock }
  } else if (steep > 0.9) return { floor: 'stone', tint: rock }
  if (y < 0.75) return { floor: 'wet' }
  if (y < 1.7 + hills(x / 13, z / 13, 6) * 0.4 || byPond(x, z)) return { floor: 'sand', tint: sand }
  return { floor: 'grass', tint: grassAt(x, z) }
}

const sun: V3 = [-0.5, 0.72, 0.48]
export const island: MapDef = {
  // One sees where the sea stops (places/coast/edge.ts has its side, and the buoys).
  ends: true,
  id: 'island', half: 384, sea: 0, land, paint, roads: ROADS, waters: WATERS, places: PLACES, build: grow,
  // Inside the ring road, and on it, the ground is the ring's, whatever the rectangles say. Those have no straight edges either.
  whose(x, z) {
    const r = Math.hypot(x, z)
    if (r < 182) return r < FOOT - 4 ? 'heap' : 'ring'
    const p = PLACES.find((p) => !p.y && inside(p, x, z))
    return p && Math.min(p.rx - Math.abs(x - p.x), p.rz - Math.abs(z - p.z)) > 5 + 7 * blots(x / 13, z / 13, 13) ? p.id : 'ring'
  },
  weather: { top: [0.24, 0.68, 0.96], low: [0.86, 0.95, 0.98], sun, glow: [1.08, 1.02, 0.92], shade: [0.6, 0.62, 0.86], haze: [90, 560], clouds: 0.4, rain: 0 },
  start: { at: [0, 4, 268], yaw: Math.PI / 2 },
}
