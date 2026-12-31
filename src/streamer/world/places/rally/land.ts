import { clamp, hills, mix, rise } from '../../land/noise'
import type { Paint } from '../../types'
import { GAP, highAt, LAP, trackAt, trackNear, TUNNEL, UNDER, wideAt } from './line'

// The ground under the race track. It takes its height from the road nearest to it, so that the hill, the hollow and the infield
// come by themselves; then come the cut under the missing bridge, the pond, the car park and the cape.

/** The pond the ducks drive round and never look at. */
export const POND = { x: 270, z: 143, rx: 14, rz: 26, y: 2.9 } as const
export const inPond = (x: number, z: number): number => Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz)
export const CARPARK = { x: 284, z: 42, rx: 16, rz: 20, y: 12 } as const

const SPOTS: (readonly [x: number, z: number, y: number])[] = []
for (let s = 0; s < LAP; s += 4) {
  // Where one road passes over the other the ground is cut, further down.
  if ((s > GAP.from + 1 && s < GAP.to - 1) || (s > UNDER.from && s < UNDER.from + 40)) continue
  const [x, y, z] = trackAt(s).at
  SPOTS.push([x, z, y])
}
/** A shoulder west of the giant cone, from which one gets up on it; and the low bank between the pond and the lower road. */
SPOTS.push([228, 78, 10], [227, 84, 9.8], [223, 74, 9.4], [262, 112, 4.4], [257, 121, 4.8], [256.5, 115, 4.4], [254.5, 111, 4.1])

// Level round the box of the pit (lane.ts).
SPOTS.push([209, 76, 8.5], [212.5, 77.5, 8.5], [216, 79, 8.6], [205.5, 84.5, 8.2], [212.5, 68, 8.5], [223, 68, 9.1], [220, 65, 8.9])

/** All of them in one row: each point of the land asks every one. */
const FLAT = Float64Array.from(SPOTS.flat())

/** The lower road where it goes through under the upper one: from the bend E straight to I1. */
const [E, I] = [trackAt(UNDER.from).at, trackAt(UNDER.to).at]
const long = Math.hypot(I[0] - E[0], I[2] - E[2])
export const LOWER = { x: E[0], z: E[2], dx: (I[0] - E[0]) / long, dz: (I[2] - E[2]) / long, long } as const
/** How far along the lower road a point is, and how far beside it: below 0 towards the giant cone. */
export function byLower(x: number, z: number): { along: number; off: number } {
  const [px, pz] = [x - LOWER.x, z - LOWER.z]
  return { along: px * LOWER.dx + pz * LOWER.dz, off: px * LOWER.dz - pz * LOWER.dx }
}
/** How far from its middle the walls of the cut stand. */
export const CUT = 6.6

/** Metres inland from the edge of the cape; below 0 out at sea. West of it the island has land of its own. */
const shore = (x: number, z: number): number =>
  Math.min(306 - x, 207 + 24 * (1 - rise(215, 250, x)) - z, z - 13) + hills(x / 13, z / 13, 51) * 2 + hills(x / 5, z / 5, 52) * 0.7 - 1

export function land(x: number, z: number, island: number): number {
  const ring = rise(181, 194, Math.hypot(x, z))
  if (!ring) return island
  let [sum, all] = [5 * 6e-6, 6e-6]
  for (let i = 0; i < FLAT.length; i += 3) {
    const dx = x - FLAT[i]!, dz = z - FLAT[i + 1]!, d = dx * dx + dz * dz + 6
    const w = 1 / (d * d)
    sum += FLAT[i + 2]! * w
    all += w
  }
  let y = sum / all

  const park = Math.max(Math.abs(x - CARPARK.x) - CARPARK.rx, Math.abs(z - CARPARK.z) - CARPARK.rz)
  y = mix(y, CARPARK.y, 1 - rise(0, 9, park))

  const { along, off } = byLower(x, z)
  if (along > -6 && along < long + 6) {
    const d = Math.abs(off)
    const low = highAt(UNDER.from + clamp(along, 0, long))
    // Under the upper road a wall, beside it a bank.
    const under = 1 - rise(7, 13, Math.abs(x - 245.2))
    const bank = Math.max(0, d - CUT) * mix(0.85, 9, under)
    const ends = rise(0, 14, Math.min(along + 6, long + 6 - along))
    y = mix(y, Math.min(y, low - 0.1 + bank), ends)
  }

  // Under the floors that are no land it keeps out of the way.
  if (x > 232 && x < 266 && z > 22 && z < 148) {
    const { s, side } = trackNear(x, z, 12)
    const wide = Math.abs(side)
    if (s > TUNNEL.mouth - 7 && s < GAP.to + 27) y = Math.min(y, highAt(s) - mix(0.7, 0.2, rise(6, 10, wide)) + Math.max(0, wide - 10))
  }

  const pond = inPond(x, z)
  if (pond < 1.5) y = pond < 1 ? mix(1.4, POND.y - 0.1, rise(0.6, 1, pond)) : mix(POND.y - 0.1, Math.max(y, 4.6), rise(1, 1.32, pond))

  y += hills(x / 9, z / 9, 53) * 0.25
  y = mix(island, y, rise(-6, 0.5, shore(x, z)))
  return mix(island, y, ring)
}

export function paint(x: number, z: number, y: number, steep: number): Paint | null {
  // The wall of the cape, up to a green lip: along its shore, and not where the land's squares are steep, or it has teeth.
  const cape = shore(x, z)
  if (y > -1.5 && y < 40 && cape < 0.2 + hills(x / 4, z / 4, 54) * 0.6 && steep > 0.3) return { floor: 'stone', tint: [0.72, 0.62, 0.66] }
  if (y < 1.2) return null
  if (steep > 0.95 && cape < 9) return { floor: 'stone', tint: [0.72, 0.62, 0.66] }
  if (inPond(x, z) < 1.06) return { floor: 'sand', tint: [0.82, 0.74, 0.56] }
  if (Math.abs(x - CARPARK.x) < CARPARK.rx && Math.abs(z - CARPARK.z) < CARPARK.rz) return { floor: 'road', tint: [0.33, 0.44, 0.57] }
  // Mown in stripes, as grass is where people race. It is grass under the floors that are no land as well: one sees it below the ends of the bridge.
  const stripe = Math.floor((x * 0.89 + z * 0.45) / 7) & 1
  return { floor: 'grass', tint: stripe ? [0.36, 0.63, 0.36] : [0.4, 0.68, 0.38] }
}

/** Where cars leave the road: outside the bends a bed of gravel. [from s, to s, which side of the road, how wide]. */
const GRAVEL: readonly (readonly [s0: number, s1: number, side: 1 | -1, wide: number])[] = [[72, 128, -1, 6], [262, 356, 1, 4.2], [392, 442, 1, 4.6], [494, 524, 1, 6], [528, 556, -1, 7], [556, 600, -1, 4.2], [606, 654, -1, 6]]
/** The same as it is on the island, where nobody mows: gravel outside the bends, bare earth where they have cut the corners and all along the edge of the road. */
export function dressed(x: number, z: number, y: number, steep: number): Paint | null {
  const p = paint(x, z, y, steep)
  if (p?.floor !== 'grass') return p
  const { s, side } = trackNear(x, z, y), edge = Math.abs(side) - wideAt(s) / 2
  if (edge > 9 || edge < -0.5 || (s > TUNNEL.mouth - 5 && s < GAP.to + 27)) return p
  const rough = hills(x / 2.1, z / 2.1, 57) * 1.2 + hills(x / 0.9, z / 0.9, 58) * 0.5
  for (const [s0, s1, k, wide] of GRAVEL) if (s > s0 && s < s1 && Math.sign(side) === k) {
    const ends = Math.min(1, (s - s0) / 8, (s1 - s) / 8)
    if (edge < wide * ends + rough) return { floor: 'sand', tint: hills(x / 3.3, z / 3.3, 59) > 0.25 ? [0.66, 0.6, 0.55] : [0.74, 0.68, 0.61] }
  }
  // Worn: widest where the road bends that way.
  return edge < 0.55 + rough * 0.9 ? { floor: 'dirt', tint: [0.5, 0.4, 0.3] } : p
}
