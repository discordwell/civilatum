import { hills, mix, rise } from './noise'

/** The shore: how far out it is, at so many degrees from the east, going round by the south. `wall` 1 is a cliff, 0 a beach. */
const SHORE: readonly (readonly [at: number, out: number, wall: number])[] = [
  [0, 288, 0.6], [5, 312, 1], [15, 322, 1], [25, 342, 1], [32, 362, 1], [38, 350, 1], [45, 304, 0.8], [56, 290, 0.6], [66, 304, 0.3],
  [77, 298, 0], [90, 289, 0], [103, 297, 0], [113, 272, 0], [124, 268, 0], [136, 300, 0.05], [147, 322, 0.2], [160, 322, 0.1], [168, 304, 0],
  [172, 312, 0.1], [176, 338, 0.7], [180, 330, 0.7], [185, 304, 0.2], [190, 308, 0], [195, 306, 0.6], [203, 322, 1], [211, 326, 1], [218, 313, 1],
  [225, 318, 1], [233, 300, 0.9], [241, 274, 0.5], [249, 290, 0], [255, 284, 0], [270, 264, 0], [285, 284, 0], [291, 290, 0.2], [298, 270, 0.4],
  [306, 288, 0.9], [313, 306, 1], [321, 326, 1], [331, 314, 1], [340, 292, 0.9], [350, 268, 0.4],
]

/** How far inland a point is, in metres, and below 0 in the sea; and how much of a cliff the shore is there. */
export function shore(x: number, z: number): { e: number; wall: number } {
  const a = ((Math.atan2(z, x) * 180) / Math.PI + 360) % 360
  const n = SHORE.length
  let i = 0
  while (i < n - 1 && SHORE[i + 1][0] <= a) i++
  const [p, q] = [SHORE[i], SHORE[(i + 1) % n]]
  const u = rise(0, 1, (a - p[0]) / ((q[0] - p[0] + 360) % 360))
  const rough = hills(x / 26, z / 26, 1) * 4.5 + hills(x / 12, z / 12, 2) * 1.4
  return { e: mix(p[1], q[1], u) + rough - Math.hypot(x, z), wall: mix(p[2], q[2], u) }
}

/** Rocks in the sea: middle, how wide, how high. The flat ones are sandbanks. */
const ROCKS: readonly (readonly [x: number, z: number, wide: number, high: number])[] = [
  [-352, -88, 12, 18], [-336, -108, 6, 8], [346, -34, 12, 9], [356, -58, 6, 13], [150, 326, 18, 2.4], [262, 282, 9, 11], [-132, -334, 9, 6],
  [10, -326, 9, 2.5], [-214, 288, 14, 2.2], [-236, 300, 6, 7],
]
export function rocks(x: number, z: number): number {
  let y = -7
  for (const [rx, rz, wide, high] of ROCKS) {
    if (Math.abs(x - rx) > wide * 2 || Math.abs(z - rz) > wide * 2) continue
    const d = Math.hypot(x - rx, z - rz) + hills(x / 5, z / 5, 5) * 1.6
    y = Math.max(y, mix(-7, high, 1 - rise(wide * 0.55, wide * 1.4, d)))
  }
  return y
}
