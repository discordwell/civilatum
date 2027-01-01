import { around, hills, mix, rise } from '../land/noise'
import { bed } from './stream'

// How high the alp lies: a mountain side with four steps in it, from the edge in the south to the wood in the north, and everywhere but there it ends in a cliff over the clouds.

/** The edge: how far out it is, at so many degrees from the east, going round by the south. In the north there is none: there a wall of stones ends the pasture, and behind it the mountain goes on (WALL). */
const RIM: readonly (readonly [at: number, out: number])[] = [
  [0, 296], [12, 304], [24, 296], [38, 284], [46, 280], [52, 264], [66, 236], [80, 226], [90, 230], [100, 238], [114, 246], [128, 252], [142, 262], [156, 284], [170, 284], [184, 296], [197, 318],
  [208, 390], [220, 620], [300, 620], [309, 480], [317, 366], [325, 304], [334, 284], [342, 288], [351, 293],
]
/** Where the pasture ends in the north: a wall of stones without mortar, as high as a man's chest, 17 m for a mouse. From the edge in the west to the edge in the north-east, where it turns the corner. */
export const WALL: readonly (readonly [x: number, z: number])[] = [
  [-336, -156], [-348, -204], [-352, -262], [-342, -312], [-298, -336], [-212, -346], [-110, -340], [-12, -350], [92, -360], [184, -368], [246, -352], [258, -347], [268, -338.5], [275, -327], [278, -314], [276, -301], [270, -289],
]
const out = around(RIM)
/** How far from the edge a point is, inland, and below 0 out in the air. */
export function edge(x: number, z: number): number {
  const a = (Math.atan2(z, x) * 180) / Math.PI
  return out(a, 0) + hills(x / 24, z / 24, 1) * 5 + hills(x / 9, z / 9, 2) * 1.6 - Math.hypot(x, z)
}

/** From south to north: the yard, the step with tree and mill, the high meadow, rocks and wood; and then nobody gets any further. */
const STEPS: readonly (readonly [z: number, y: number])[] = [
  [-384, 125], [-352, 118], [-326, 110], [-300, 103], [-268, 98], [-242, 86], [-222, 77], [-172, 73], [-146, 68], [-104, 57], [-72, 51], [-24, 45], [8, 38], [40, 27], [60, 22.6], [130, 21.4], [190, 23], [240, 17],
]
/** How high it is at so much from the north, without its humps. */
export function step(z: number): number {
  let i = 1
  while (i < STEPS.length - 1 && STEPS[i][0] < z) i++
  const [[a, p], [b, q]] = [STEPS[i - 1], STEPS[i]]
  return mix(p, q, rise(a, b, z))
}
/** The hut is built into the slope: before it lies the yard, behind it the ground is as high as its first floor. */
export const HUT = { x: 42, z: 48, yard: 22, back: 52 } as const

/** Humps to roll over: middle, how wide, how much higher. */
const HUMPS: readonly (readonly [x: number, z: number, wide: number, high: number])[] = [
  [0, 206, 34, 5], [-86, -118, 26, 5], [92, -112, 24, 4.5], [-120, -60, 24, 4], [118, -30, 22, 3.5], [-250, 40, 26, 4], [64, -236, 22, 5], [-96, -262, 24, 6], [-262, -120, 26, 6], [112, 160, 24, 3],
]

export function land(x: number, z: number): number {
  const e = edge(x, z)
  // Behind the foot of the cliff there is no land any more, only air: as a flat sheet under the clouds it had lain before them.
  if (e < -14) return NaN
  // The steps are not the same everywhere: here they come sooner and there later.
  let y = step(z + hills(x / 95, z / 130, 3) * 15 + hills(x / 38, z / 38, 4) * 4)
  // To the west and the east it falls a little.
  y -= rise(120, 300, Math.abs(x)) * 5
  for (const [px, pz, wide, high] of HUMPS) {
    if (Math.abs(x - px) >= wide * 2 || Math.abs(z - pz) >= wide * 2) continue
    const d = Math.hypot(x - px, z - pz) / wide
    if (d < 2) y += high * (1 - rise(0, 2, d))
  }
  const flat = Math.min(rise(40, 70, Math.abs(x)) + rise(46, 60, Math.abs(z - 92)), 1)
  y = mix(HUT.yard, y, flat) + (hills(x / 44, z / 44, 5) * 1.9 + hills(x / 17, z / 17, 6) * 0.55) * flat
  // The hut's own ground.
  const house = Math.max(Math.abs(x) - HUT.x, Math.abs(z) - HUT.z)
  if (house < 26) y = mix(mix(HUT.back, HUT.yard, rise(-HUT.z, HUT.z - 26, z)), y, rise(0, 26, house))
  y = bed(x, z, y)
  if (e > 12) return y
  // A lip of turf, and then it goes down.
  return e > 0 ? y - 1.2 * (1 - rise(0, 12, e)) : mix(y - 1.2, -46, rise(0, 9, -e))
}
