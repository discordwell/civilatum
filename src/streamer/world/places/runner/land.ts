import { hills, mix, rise } from '../../land/noise'
import { shore } from '../../land/shore'
import type { Paint } from '../../types'
import { across, find, HALF, on, POINTS } from './line'
import { RAIL } from './ways'

// The hill under the road: it is as high as the road is wherever the road is, and runs out into the meadow on one side and down a cliff into the sea on the other. Before the last
// bend the sea comes in, a cove as wide as a cottage.

/** Every third metre of the road, and points of the hill that no road runs over: x, z, height. */
const BONES: readonly (readonly [x: number, z: number, y: number])[] = [
  ...POINTS.filter((_, i) => i % 6 === 0).map((p) => [p.x, p.z, p.y] as const),
  [-108, 232, 23], [-118, 230, 22], [-84, 226, 27], [-93, 218, 21.5], [-112, 204, 17.5], [-86, 212, 20], [-150, 180, 6.6], [-140, 176, 7], [-126, 236, 22.6], [-128, 232, 21.9], [-121, 235, 22.6], [-158, 183, 6.8],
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

/** The belt lies in a cutting: how high the ground may be there. */
const [CUT, WIDE] = [0.95, 4.3]
function under(x: number, z: number): { most: number; far: number } {
  const p = RAIL.points
  let [far, most] = [Infinity, Infinity]
  for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1]!, p[i]!], [dx, dz] = [b[0] - a[0], b[2] - a[2]]
    const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1)))
    const d = Math.hypot(a[0] + dx * u - x, a[2] + dz * u - z)
    if (d < far) [far, most] = [d, mix(a[1], b[1], u) - CUT]
  }
  return { most, far }
}

/** So far under what one rides on the ground is, that no corner of it looks through; and beside it. */
const UNDER = 0.5, BESIDE = 0.3
/** How far beside the road its hollow goes up into the hill. */
const RUNS = 5

export function land(x: number, z: number, y: number): number {
  const far = near(x, z), sea = shore(x, z).e
  // Steep on the side of the sea, and a slope one can roll up on the other.
  const k = 1 - rise(8, mix(14, 33, rise(2, 34, sea)), far)
  let out = mix(y, hill(x, z) + (hills(x / 11, z / 11, 22) * 0.7 + hills(x / 5, z / 5, 23) * 0.25) * rise(5, 10, far), k)
  out = mix(out, -3.4, cove(x, z))
  const belt = under(x, z)
  if (belt.far < 14) out = Math.min(out, belt.most + Math.max(0, belt.far - WIDE) * 1.1)
  const here = find(x, z)
  if (!here) return out
  const p = on(here.s), side = Math.sign(here.u) || 1, wide = Math.abs(here.u)
  // The wall of a bend stands by itself; under it, and beyond it, the hill does as it likes.
  const outer = Math.max(0, p.wall * side)
  const flat = p.y + across(p.wall, side * Math.min(wide, HALF)) * (1 - 0.75 * outer)
  const ledge = flat - mix(UNDER, BESIDE, rise(HALF + 0.2, HALF + 1.6, wide)) + rise(HALF + 1, HALF + RUNS, wide) * 1.05 * (1 - outer)
  // Where the cove is it lies over the water.
  return Math.min(belt.far < WIDE ? belt.most : Infinity, mix(ledge, out, Math.max(rise(HALF + 0.6, HALF + RUNS, wide), cove(x, z) * outer, cove(x, z) * rise(-1, 1.5, here.u * side))))
}

/** Grass as far out as the hill is a hill, and where it breaks off to the sea, or into the cove, rock: along a line one could draw, for how steep the land's squares are makes teeth of it. Under the
 * rug and at its edge the ground is bare, trodden earth. Null: as everywhere on the island. */
export function ground(x: number, z: number, y: number, steep: number): Paint | null {
  const here = find(x, z)
  if (here && Math.abs(here.u) < HALF + 0.5 && here.s > 0 && Math.abs(y - on(here.s).y) < 3) return { floor: 'dirt', tint: [0.62, 0.5, 0.34] }
  const far = near(x, z)
  if (y < 1.6 || far > 40) return null
  const rag = hills(x / 6, z / 6, 24), rock: Paint = { floor: 'stone', tint: [0.8, 0.69, 0.68] }
  if (cove(x, z) > 0.06 + rag * 0.05) return rock
  if (steep > (shore(x, z).e < 26 || far < 9 ? (far > 8.6 + rag * 0.8 ? 0.5 : 9) : 1.35 + rag * 0.25)) return rock
  const high = rise(4, 26, y), blot = 0.96 + hills(x / 14, z / 14, 25) * 0.07
  return { floor: 'grass', tint: [(0.62 - high * 0.1) * blot, (0.8 + high * 0.02) * blot, (0.36 + high * 0.02) * blot] }
}
