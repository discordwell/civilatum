import { clamp, hills, mix, rise } from '../../land/noise'
import { river } from '../../land/river'
import type { RGB, Road, V3 } from '../../types'
import { WAY } from './way/on'

// The mountain's shape, and where its roads lie. Bearings are degrees seen from above, 0 south, 90 east, 180 north, 270 west,
// as in the climb on its top (roll/model.ts spotAt): from the foot to the button everything winds the same way, to the left.

/** Its foot and the edge of the terrace on its top: metres from the axis, and how high. */
export const FOOT = { r: 88, y: 8 }, TERRACE = { r: 33, y: 40 }
/** Where the climb of roll/ stands: x 0 of its way is here, at the height of its first plate. */
export const CLIMB = 47.22

export const bear = (degrees: number, r: number, y: number): V3 => {
  const b = (degrees * Math.PI) / 180
  return [Math.sin(b) * r, y, Math.cos(b) * r]
}
/** The bearing of a point, 0 to 360. */
export const bearing = (x: number, z: number): number => ((Math.atan2(x, z) * 180) / Math.PI + 360) % 360
export const outAt = (x: number, z: number): number => Math.hypot(x, z)

/** Six layers, the oldest at the bottom: the places in the order in which they get their colour. `y`: where it begins. */
export const LAYERS = [
  { id: 'plate', y: 7, tint: [0.66, 0.74, 0.84] }, { id: 'trail', y: 12, tint: [0.93, 0.7, 0.36] }, { id: 'rally', y: 18, tint: [0.42, 0.43, 0.54] },
  { id: 'coast', y: 24, tint: [0.98, 0.74, 0.7] }, { id: 'flips', y: 29, tint: [0.36, 0.56, 0.9] }, { id: 'exit', y: 35, tint: [0.72, 0.6, 0.86] },
] as const satisfies readonly { id: string; y: number; tint: RGB }[]
export type Layer = (typeof LAYERS)[number]
export const layerAt = (y: number): Layer => LAYERS.find((l, i) => y < (LAYERS[i + 1]?.y ?? Infinity)) ?? LAYERS[0]

/** The wide way: from the plate's spoke up to the terrace, by its points. */
const WIDE: readonly (readonly [number, number] | V3)[] = [[-4, 112], [7, 97], [21, 8, 85], ...(WAY ? [[30.6, 9.8, 78.2], [36.3, 10.8, 74.3], [41.7, 11.8, 70]] as const : []), [47, 13, 65], [61, 17, 39], [65, 21, 12], [58, 25, -12],
  [45, 28, -30], [28, 31, -40], [10, 33, -43], [-6, 36, -40], [-19, 38, -31], [-26, 40, -20]]
/** How high it is at this bearing, and past its end. */
const wideAt = (b: number): number => {
  const at = (i: number): number => bearing(WIDE[i]!.at(0)!, WIDE[i]!.at(-1)!)
  for (let i = 3; i < WIDE.length; i++) if (b <= at(i)) {
    const [p, q] = [WIDE[i - 1]! as V3, WIDE[i]! as V3]
    return mix(p[1], q[1], clamp((b - at(i - 1)) / (at(i) - at(i - 1))))
  }
  return TERRACE.y
}
/** What it is made of changes with the layer it goes through. */
const FLOORS = {
  plate: { floor: 'plate', tint: [0.7, 0.76, 0.84] }, trail: { floor: 'wood', tint: [0.9, 0.64, 0.36] }, rally: { floor: 'road', tint: [0.4, 0.4, 0.5] },
  coast: { floor: WAY ? 'wet' : 'sand', tint: [1, 0.86, 0.6] }, flips: { floor: 'rubber', tint: [0.24, 0.46, 0.88] }, exit: { floor: 'road', tint: [0.52, 0.42, 0.5] },
} as const
export const wide: Road = {
  id: 'heap.wide', points: WIDE, wide: 8, ...(WAY && { wides: [8, 8, 8, 7.6, 7.4, 7.4, 7.6, 7.6, 7.4, 7.2, 7.2, 7.2, 7, 7, 7, 7, 7], banks: [0, 0, 0, 7, 14, 9, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }), steep: 9, main: true,
  // Up to the foot of the mountain whoever does not steer is led. From there on he is not.
  pull: (x, z) => (WAY && outAt(x, z) < 88 ? 0.06 : 1),
  gone: (x, z) => WAY && slid(bearing(x, z), outAt(x, z)) > 0.5,
  paint(x, z) {
    // It begins on the plate's spoke, a little beside it, and there it is that road.
    if (outAt(x, z) > FOOT.r + 9) return { floor: 'road' }
    const b = bearing(x, z)
    return FLOORS[b > 330 || b < 14 ? 'plate' : layerAt(wideAt(b)).id]
  },
}
/** Where the paper that missed rolls down: a worn gully to the west. */
export const gully: Road = { id: 'heap.gully', points: [[-33, WAY ? 38.4 : 39.7, -5], [-40, WAY ? 34.6 : 36, -8], [-66, 21.4, -12], [-91.6, 7, -16]], wide: 7, steep: 40, dish: 1.1,
  paint: { floor: 'paper', tint: [0.86, 0.85, 0.9] } }

/** How far out the slope is at this height. */
export const slopeAt = (y: number, b: number): number => {
  const edge = edgeAt(b)
  return edge + ((TERRACE.y - y) * (FOOT.r - edge)) / (TERRACE.y - FOOT.y)
}
/** The terrace is broader where the gate's ramp begins. */
const edgeAt = (b: number): number => TERRACE.r + (WAY ? 0 : 3) * rise(232, 246, b) * (1 - rise(300, 314, b))

/** Where the road has slid down the mountain, by bearings; there is nothing left but three planks (way/planks.ts), and the blue mats that hang there (way/mats.ts).
 * And how far out its middle was at both ends. */
const SLIDES = [{ from: 37.5, to: 57.5, out: [79.7, 72.6] }, { from: 137.2, to: 169.5, out: [50.8, 43.4] }] as const
/** 1 in the middle of that. */
export function slid(b: number, r: number): number {
  let most = 0
  for (const { from, to, out } of SLIDES) if (b > from - 2 && b < to + 2) {
    const off = Math.abs(r - mix(out[0], out[1], clamp((b - from) / (to - from))))
    most = Math.max(most, rise(from - 1.5, from + 1, b) * (1 - rise(to - 1, to + 1.5, b)) * (1 - rise(7, 11, off)))
  }
  return most
}

/** The land here, given the island's own. */
export function land(x: number, z: number, y: number): number {
  const r = outAt(x, z)
  if (r > FOOT.r + 9) return y
  const b = bearing(x, z)
  const edge = edgeAt(b)
  const rough = (hills(x / 9, z / 9, 41) * 1.1 + hills(x / 4, z / 4, 42) * 0.5) * rise(1, 8, r - edge) * rise(0, 10, FOOT.r - r)
  let own = r < edge ? TERRACE.y : TERRACE.y - ((r - edge) * (TERRACE.y - FOOT.y)) / (FOOT.r - edge) + rough
  if (WAY) own -= 4.4 * slid(b, r) + 7 * rise(243, 249, b) * (1 - rise(279, 286, b)) * rise(25.5, 28.5, r) * (1 - rise(33, 46, r))
  // The court before the screen, and the hollow in which it stands: under its case the land is flat, and close up to its sides again, so that
  // nobody rolls in between.
  own = mix(own, 7.2, (1 - rise(15.5, 18.5, Math.abs(x))) * (1 - rise(-49.4, -47.4, z)) * +(z < 0))
  // The shelf beside the wide way, with something soft on it.
  own = mix(25.4, own, rise(6.5, 11, Math.hypot(x - 62, z + 22.6)))
  own = mix(y, own, rise(12, 18, river(x, z).d))
  return mix(own, y, rise(FOOT.r - 3, FOOT.r + 8, r))
}

/** A soft line through points, about `step` metres apart. */
export function smooth(p: readonly V3[], step: number): V3[] {
  const get = (i: number): V3 => p[Math.max(0, Math.min(p.length - 1, i))]!
  const out: V3[] = []
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
    const n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / step))
    for (let k = 0; k < n; k++) {
      const t = k / n
      out.push([0, 1, 2].map((j) => 0.5 * (2 * b[j]! + (c[j]! - a[j]!) * t + (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]!) * t * t
        + (3 * b[j]! - a[j]! - 3 * c[j]! + d[j]!) * t * t * t)) as unknown as V3)
    }
  }
  out.push(p.at(-1)!)
  return out
}

/** From the terrace over the rim of the basket to the foot of the climb: it takes over from the wide way in one bow. */
export const RAMP: readonly V3[] = smooth(WAY ? [[-26.6, 40, -19.2], [-28.9, 40, -15.4], [-29.8, 40.3, -11.8], [-29.7, 41.1, -8.2], [-29.5, 42.1, -4], [-29.3, 43, 0.5], [-29, 43.9, 5], [-27.6, 45, 9],
  [-23, 46.4, 15], [-17, 47.3, 18], [-11, 47.3, 18], [-5.9, 47.2, 17.5]] : [[-26.6, 40, -19.2], [-29.3, 40.25, -14.2], [-30.8, 41.7, -7], [-30.2, 43.4, 1.2], [-27.4, 45, 9], [-23, 46.4, 15],
  [-17, 47.3, 18], [-11, 47.3, 18], [-5.9, 47.2, 17.5]], 1)
/** The wide way as the builder lays it (land/roads.ts), and the ramp on the end of it: the whole way up as one line. */
export const UP: readonly V3[] = [...smooth(WIDE.map((p): V3 => (p.length === 3 ? p : [p[0], 7.1, p[1]])), 2).slice(0, -1), ...RAMP]
/** Where the ring stands on it, and which way one goes through. */
const here = RAMP.findIndex((p) => p[2] > 8)
export const RING = { at: RAMP[here]!, yaw: Math.atan2(RAMP[here - 1]![2] - RAMP[here + 1]![2], RAMP[here + 1]![0] - RAMP[here - 1]![0]), hole: 3.4, high: 4.6, half: 1.25 }
