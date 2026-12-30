import { hills, mix, rise } from '../../land/noise'
import { shore } from '../../land/shore'
import { across, find, HALF, on, POINTS } from './line'

// The hill under the road: it is as high as the road is wherever the road is, and runs out into the meadow on one side and down a cliff into the sea on the other. Before the last
// bend the sea comes in, a cove as wide as a cottage.

/** Every third metre of the road, and points of the hill that no road runs over: x, z, height. */
const BONES: readonly (readonly [x: number, z: number, y: number])[] = [
  ...POINTS.filter((_, i) => i % 6 === 0).map((p) => [p.x, p.z, p.y] as const),
  [-108, 232, 23], [-118, 230, 22], [-84, 226, 27], [-93, 218, 21.5], [-112, 204, 17.5], [-86, 212, 20], [-150, 180, 6.6], [-140, 176, 7],
]
/** The hill without its road. */
function hill(x: number, z: number): number {
  let [sum, all] = [0, 0]
  for (const [a, b, y] of BONES) {
    const d = (a - x) ** 2 + (b - z) ** 2 + 4, w = 1 / (d * d)
    sum += w * y
    all += w
  }
  return sum / all
}
/** Metres to the nearest of them. */
function near(x: number, z: number): number {
  let d = Infinity
  for (const [a, b] of BONES) d = Math.min(d, (a - x) ** 2 + (b - z) ** 2)
  return Math.sqrt(d)
}

/** The cove: 1 in it, 0 outside. */
const COVE = { x: -178, z: 202, rx: 17, rz: 31 }
const cove = (x: number, z: number): number => 1 - rise(0.72, 1.12, Math.hypot((x - COVE.x) / COVE.rx, (z - COVE.z) / COVE.rz) + hills(x / 9, z / 9, 21) * 0.09)

/** So far under what one rides on the ground is, that no corner of it looks through; and beside it. */
const UNDER = 0.35, BESIDE = 0.12
/** How far beside the road its hollow goes up into the hill. */
const RUNS = 5

export function land(x: number, z: number, y: number): number {
  const far = near(x, z), sea = shore(x, z).e
  // Steep on the side of the sea, and a slope one can roll up on the other.
  const k = 1 - rise(8, mix(14, 33, rise(2, 34, sea)), far)
  let out = mix(y, hill(x, z) + (hills(x / 11, z / 11, 22) * 0.7 + hills(x / 5, z / 5, 23) * 0.25) * rise(5, 10, far), k)
  out = mix(out, -3.4, cove(x, z))
  const here = find(x, z)
  if (!here) return out
  const p = on(here.s), side = Math.sign(here.u) || 1, wide = Math.abs(here.u)
  // The wall of a bend stands by itself; under it, and beyond it, the hill does as it likes.
  const outer = Math.max(0, p.wall * side)
  const flat = p.y + across(p.wall, side * Math.min(wide, HALF)) * (1 - 0.75 * outer)
  const ledge = flat - mix(UNDER, BESIDE, rise(HALF - 0.6, HALF + 0.4, wide)) + rise(HALF + 0.8, HALF + RUNS, wide) * 0.9 * (1 - outer)
  // Where the cove is it lies over the water.
  return mix(ledge, out, Math.max(rise(HALF + 0.6, HALF + RUNS, wide), cove(x, z) * outer, cove(x, z) * rise(-1, 1.5, here.u * side)))
}
