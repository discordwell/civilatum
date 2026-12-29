import { hills, mix, rise } from '../../land/noise'
import { beyond, patch } from '../../land/patch'
import type { Paint, Place, RGB, Road } from '../../types'

// The prairie: gold grass in long waves, a hill for the daisies, the street, and the trails.

const dirt: Paint = { floor: 'dirt', tint: [0.88, 0.63, 0.38] }
const gold: RGB = [0.98, 0.78, 0.35], pale: RGB = [1, 0.86, 0.47], tan: RGB = [0.93, 0.68, 0.29]
export const RECT = { x: -238, z: 90, rx: 102, rz: 94 }
/** The hill with the daisies on it. */
export const HILL = { x: -246, z: 120, r: 14, high: 6 }
/** The train goes round it, clockwise as seen from above. */
export const TRACK = { rx: 30, rz: 26 }
/** Where the West is. */
export const WEST = { x: -312, y: 6.8, z: 20, yaw: -2.68 }
/** The main street, from the folder to the gate: its middle line. */
export const STREET = { x: -190, z: 98, yaw: (-151 * Math.PI) / 180 }

export const roads: readonly Road[] = [
  { id: 'trail.west', wide: 5, paint: dirt, points: [[-190, 98], [-201, 100], [-214, 5.9, 98], [-223, 5.3, 94.6], [-232, 4.9, 87]] },
  { id: 'trail.track', wide: 5.6, paint: { floor: 'dirt', tint: [0.8, 0.55, 0.33] }, loop: true, steep: 7, points: Array.from({ length: 24 }, (_, i) =>
    [HILL.x + Math.cos((i * Math.PI) / 12) * TRACK.rx, HILL.z + Math.sin((i * Math.PI) / 12) * TRACK.rz] as const) },
  // It begins a little before the head of the plank, which lies on the sand, and in its line, so that one is led onto it. (A height is only
  // kept where the next point has one too.)
  { id: 'trail.herd', wide: 5, wides: [2.4, 3.8, 5, 5, 5, 5, 5, 5], paint: dirt, steep: 14, bridge: false,
    points: [[-216.7, 2.7, 84.7], [-218.1, 4.1, 89.2], [-220.6, 94.4], [-227.5, 91], [-237.5, 90.2], [-244, 96.5], [-246, 105], [-246, 118]] },
  { id: 'trail.north', wide: 3.4, paint: dirt, bridge: false, points: [[-232, 87], [-235.8, 3.2, 79], [-236, 3.05, 76.6]] },
  { id: 'trail.cape', wide: 3.6, paint: dirt, points: [[-236, 3.05, 42.4], [-236.2, 3.2, 40], [-240, 30], [-256, 14], [-286, 7], [-305, 16.5]] },
]

/** Both ends of the footbridge. */
const FORDS: readonly (readonly [x: number, z: number, y: number, wide: number])[] = [[-236, 78, 3.05, 15], [-236, 40, 3.05, 17]]
/** Where the wagons went in: the shore is the island's own here, no steeper than 24 degrees, and whoever falls off the plank rolls out of the
 * water on either side of it. The waves and the quay begin behind it. */
const beach = (x: number, z: number): number => rise(-234, -226, x) * (1 - rise(-207, -200, x)) * (1 - rise(93, 101, z))

/** How far a point is from the main street, which is level. */
const street = (x: number, z: number): number => Math.hypot(Math.max(0, Math.abs((x + 176) * 0.875 - (z - 90) * 0.485) - 23), (x + 176) * 0.485 + (z - 90) * 0.875)

export function land(x: number, z: number, y: number): number {
  // The town stands on a quay over the river.
  const wide = 9.8 + 3.7 * rise(-172, -176, x)
  const quay = (1 - rise(wide, wide + 6, street(x, z))) * rise(178, 184, Math.hypot(x, z))
  // And under THE WEST it is level.
  const cape = (1 - rise(9, 17, Math.hypot(x - WEST.x, z - WEST.z))) * rise(-1, 3, y)
  return mix(mix(mix(prairieAt(x, z, y), 6.3, quay), WEST.y, cape), y, beach(x, z))
}
function prairieAt(x: number, z: number, y: number): number {
  if (y < 2.5) return y
  const wave = 1.6 * Math.sin((0.8 * x + z) / 9) * rise(12, 26, street(x, z)) * rise(2.5, 4.6, y) * rise(64, 88, z)
  const hill = HILL.high * (1 - rise(3, HILL.r + 3, Math.hypot(x - HILL.x, z - HILL.z)))
  // The waves run out at the hill, and at the trough: the train goes round on the level, and the oxen stand on it.
  const calm = rise(HILL.r + 18, HILL.r + 34, Math.hypot((x - HILL.x) * 0.87, z - HILL.z)) * rise(2, 16, Math.hypot(Math.max(0, Math.abs(x + 200) - 14), Math.max(0, Math.abs(z - 112) - 7)))
  let out = Math.max(y + wave * calm, 6.2 * rise(2.5, 5, y) + hill)
  for (const [fx, fz, low, wide] of FORDS) out = mix(Math.min(low, out), out, rise(2.5, wide, Math.hypot(x - fx, z - fz)))
  return mix(y, out, beyond(x, z))
}

/** Is a point the prairie's? Gold up to its wandering edge, on this side of the river. */
export const prairie = (x: number, z: number): boolean => patch(RECT, x, z) > 0 && z + x * 0.1 + hills(x / 14, z / 14, 51) * 5 > 26

export const paint: NonNullable<Place['paint']> = (x, z, y, steep) => {
  if (y < 2.2 || steep > 0.9 || !prairie(x, z)) return null
  if (Math.abs((x + 176) * 0.485 + (z - 90) * 0.875) < 7.6 + hills(x / 5, z / 5, 53) && Math.abs((x + 178) * 0.875 - (z - 91) * 0.485) < 18) return dirt
  // Long strokes of light along the crests.
  const crest = Math.sin((0.8 * x + z) / 9) + hills(x / 12, z / 12, 52) * 0.5
  return { floor: 'grass', tint: crest > 0.55 ? pale : crest < -0.7 ? tan : gold }
}
