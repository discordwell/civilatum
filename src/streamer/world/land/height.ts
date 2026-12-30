import { around, hills, mix, rise } from './noise'
import { wetted } from './river'
import { rocks, shore } from './shore'
import { FOOT } from './ways'

// How high the island lies, without what a place makes of it. By itself, because places ask for it too: whoever got it from island.ts, which has the list of all places, had an island without
// places as soon as a place was the first thing loaded, and Big Cheese's own page did not start (2026-12-30).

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
