import type { MapDef, Paint, RGB, V3 } from '../types'
import { PLACES } from '../places'
import { land } from './height'
import { grow } from './nature'
import { blots, hills, mix, rise } from './noise'
import { byPond, WATERS } from './river'
import { shore } from './shore'
import { FOOT, ROADS } from './ways'
import { inside } from './where'

// The island. How high it lies is in height.ts, its shore in shore.ts, its waters in river.ts, its roads in ways.ts; what is special about a place is in its
// own folder, places/<id>/.

const TAU = Math.PI * 2
const degrees = (x: number, z: number): number => ((Math.atan2(z, x) * 360) / TAU + 360) % 360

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
  start: { at: [0, 4, 261], yaw: Math.PI / 2 },
}
