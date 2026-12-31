import { hills, mix, rise } from '../../land/noise'
import { beyond, patch } from '../../land/patch'
import type { Paint, Place, RGB, Road } from '../../types'

// The prairie: gold grass in long waves, a hill for the daisies, the street, and the trails.

// Straw and dust, and no orange: that is his fur and his cheese, and the evening sun makes all of it warmer yet. With gold grass he was as good as painted on it (an art director, 2026-12-31).
const dirt: Paint = { floor: 'dirt', tint: [0.72, 0.66, 0.6] }
const gold: RGB = [0.68, 0.77, 0.68], pale: RGB = [0.8, 0.87, 0.8], tan: RGB = [0.6, 0.66, 0.56]
export const RECT = { x: -238, z: 90, rx: 102, rz: 94 }
/** The hill with the daisies on it. */
export const HILL = { x: -246, z: 120, r: 14, high: 6 }
/** The train goes round it, clockwise as seen from above. */
export const TRACK = { rx: 30, rz: 26 }
/** Where the West is. */
export const WEST = { x: -312, y: 6.8, z: 20, yaw: -2.68 }
/**
 * The main street, from the folder to the gate: a long bend to the right, so that from the folder one sees the fronts on its left side from the front, the sheds at its end, and
 * past them on the right the river with the tower. All that stands in the street asks here: `u` metres down it, `v` metres to its left, which is south.
 */
export const STREET = { x: -161, z: 82, yaw: -2.6354, turns: 0.0070483 } as const
const BEND = 1 / STREET.turns
const MIDDLE = { x: STREET.x + Math.sin(STREET.yaw) * BEND, z: STREET.z + Math.cos(STREET.yaw) * BEND }
export interface Along { x: number; z: number; /** The way it goes there. */ yaw: number }
export function down(u: number, v = 0): Along {
  const yaw = STREET.yaw - u * STREET.turns
  return { x: MIDDLE.x - Math.sin(yaw) * (BEND + v), z: MIDDLE.z - Math.cos(yaw) * (BEND + v), yaw }
}
const ROUND = Math.PI * 2
export function onStreet(x: number, z: number): { u: number; v: number } {
  const [dx, dz] = [x - MIDDLE.x, z - MIDDLE.z]
  // The bend would go right round: from the hill on, its angle begins again, and that is still down the street and not before it.
  const round = (((STREET.yaw - Math.atan2(-dx, -dz) + 0.6) % ROUND) + ROUND) % ROUND
  return { u: (round - 0.6) / STREET.turns, v: Math.hypot(dx, dz) - BEND }
}

/** Where the lane through the northern shed ends (land/ways.ts brings one there), and the gate FORT SUNDOWN. */
const LANE = [-203.6, 93] as const
export const GATE = { u: 51.5, v: -2.2 } as const
const EXIT = down(GATE.u, GATE.v)

export const roads: readonly Road[] = [
  { id: 'trail.west', wide: 5, paint: dirt, points: [LANE, [EXIT.x, EXIT.z], [-214, 5.9, 97.2], [-223, 5.3, 94.6], [-232, 4.9, 87]] },
  { id: 'trail.track', wide: 5.6, paint: { floor: 'dirt', tint: [0.68, 0.6, 0.55] }, loop: true, steep: 7, points: Array.from({ length: 24 }, (_, i) =>
    [HILL.x + Math.cos((i * Math.PI) / 12) * TRACK.rx, HILL.z + Math.sin((i * Math.PI) / 12) * TRACK.rz] as const) },
  // It begins a little before the head of the plank, which lies on the sand, and in its line, so that one is led onto it. (A height is only
  // kept where the next point has one too.)
  { id: 'trail.herd', wide: 5, wides: [2.4, 3.8, 5, 5, 5, 5, 5, 5], paint: dirt, steep: 14, bridge: false,
    points: [[-216.7, 2.7, 84.7], [-218.1, 4.1, 89.2], [-220.6, 94.4], [-227.5, 91], [-237.5, 90.2], [-244, 96.5], [-246, 105], [-246, 118]] },
  { id: 'trail.north', wide: 3.4, paint: dirt, bridge: false, points: [[-232, 87], [-235.8, 3.2, 79], [-236, 3.05, 76.6]] },
  // One even bend, 32 m round, down to the bridge: he comes along here at ten metres a second, and W alone has to hold him on it.
  { id: 'trail.cape', wide: 5, wides: [3.4, 3.6, 4.6, 5, 5, 5, 5, 4.4, 3.6], paint: dirt,
    points: [[-236, 3.05, 42.4], [-236, 3.2, 40], [-237.6, 30.1], [-242.1, 21.2], [-249.2, 14.1], [-258.1, 9.6], [-268, 8], [-286, 7], [-305, 16.5]] },
  // Where the wagons came out of the river again: whoever fell in drifts along here, and W leads him up to THE WEST.
  { id: 'trail.ford', wide: 6, wides: [6, 6, 5, 4.4, 4, 4], paint: dirt, bridge: false, points: [[-247, 41], [-255, 34.4], [-263, 28], [-271, 20.5], [-279, 13.5], [-288, 7.6]] },
]

/** Both ends of the footbridge. */
const FORDS: readonly (readonly [x: number, z: number, y: number, wide: number])[] = [[-236, 78, 3.05, 15], [-236, 40, 3.05, 17]]
/** Where the wagons went in: the shore is the island's own here, no steeper than 24 degrees, and whoever falls off the plank rolls out of the
 * water on either side of it. The waves and the quay begin behind it. */
const beach = (x: number, z: number): number => rise(-234, -226, x) * (1 - rise(-212, -207, x)) * (1 - rise(91, 97, z))

/** And the shore over there, below the road to THE WEST, up to the footbridge: 25 degrees all the way up from the water, or
 * whoever swims at it with W held rolls along it and out to sea. */
const FAR: readonly (readonly [x: number, z: number])[] = [[-284, 27.6], [-276, 28.2], [-262, 29.6], [-254, 32.8], [-246, 38], [-240, 42.6]]
const farBeach = (x: number, z: number): number => {
  const i = Math.max(1, FAR.findIndex((p) => p[0] >= x))
  const [a, b] = [FAR[i - 1]!, FAR[i]!]
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]]
  return ((a[1] + ((x - a[0]) / dx) * dz - z) * dx) / Math.hypot(dx, dz) * 0.46
}

/** How far a point is from the main street, which is level. */
const street = (x: number, z: number): number => {
  const { u, v } = onStreet(x, z)
  return Math.hypot(Math.max(0, -5 - u, u - 47), v)
}

export function land(x: number, z: number, y: number): number {
  // The town stands on a quay over the river.
  const wide = 9.8 + 3.7 * rise(-172, -176, x)
  const quay = (1 - rise(wide, wide + 6, street(x, z))) * rise(178, 184, Math.hypot(x, z))
  // And under THE WEST it is level.
  const cape = (1 - rise(9, 17, Math.hypot(x - WEST.x, z - WEST.z))) * rise(-1, 3, y)
  const out = mix(mix(mix(prairieAt(x, z, y), 6.3, quay), WEST.y, cape), y, beach(x, z))
  const far = farBeach(x, z)
  return far > -1 ? mix(out, Math.min(out, far), rise(-284, -272, x) * (1 - rise(-243, -239.5, x))) : out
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
  const { u, v } = onStreet(x, z)
  if (Math.abs(v) < 7.6 + hills(x / 5, z / 5, 53) && u > -1 && u < 46) return dirt
  // Long strokes of light along the crests.
  const crest = Math.sin((0.8 * x + z) / 9) + hills(x / 12, z / 12, 52) * 0.5
  return { floor: 'grass', tint: crest > 0.55 ? pale : crest < -0.7 ? tan : gold }
}
