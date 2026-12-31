// What the air of the earth does with the light of the sun, as far as it matters to somebody who stands at two thousand metres: once scattered, with a little for all the times after that. Out of it come the colours of the
// alp's sky and of the light on its peaks, at whatever height the sun stands (block.ts), so that nobody has to invent an orange. Kilometres.
import type { RGB, V3 } from '../../types'

const EARTH = 6360, TOP = 6460, EYE = EARTH + 2.1
/** What air, dust and ozone take out of a kilometre of light at sea level; and the heights over which the first two of them halve and halve again. */
const AIRY: RGB = [0.0058, 0.0135, 0.0331], DUST = 0.0034, OZONE: RGB = [0.00065, 0.00188, 0.000085], HIGH = 8, LOW = 1.25
const STEPS = 26, TO_SUN = 9

const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
/** How far it is from `p` along `d` to where a ball of that size begins or ends; nothing if it is not met. */
function out(p: V3, d: V3, r: number): number {
  const b = dot(p, d), c = dot(p, p) - r * r, q = b * b - c
  return q < 0 ? 0 : -b + Math.sqrt(q)
}
const meets = (p: V3, d: V3, r: number): boolean => {
  const b = dot(p, d), q = b * b - (dot(p, p) - r * r)
  return q > 0 && b < 0 && -b - Math.sqrt(q) > 0
}
/** How much air, dust and ozone there is at a height. */
const thick = (high: number): V3 => [Math.exp(-high / HIGH), Math.exp(-high / LOW), Math.max(0, 1 - Math.abs(high - 25) / 15)]
const left = (a: V3): RGB => [0, 1, 2].map((i) => Math.exp(-(AIRY[i as 0] * a[0] + DUST * 1.1 * a[1] + OZONE[i as 0] * a[2]))) as unknown as RGB

/** What is left of the sun's light at a point, coming from that way. */
function reaches(p: V3, sun: V3): RGB {
  if (meets(p, sun, EARTH)) return [0, 0, 0]
  const far = out(p, sun, TOP), sum: [number, number, number] = [0, 0, 0]
  for (let i = 0; i < TO_SUN; i++) {
    const u = (i + 0.5) / TO_SUN, t = far * u * u, dt = (2 * far * u) / TO_SUN
    const q = thick(Math.hypot(p[0] + sun[0] * t, p[1] + sun[1] * t, p[2] + sun[2] * t) - EARTH)
    for (let k = 0; k < 3; k++) sum[k]! += q[k]! * dt
  }
  return left(sum)
}
/** The sun itself as one sees it from here, where nothing would take anything away is 1. */
export const sunThrough = (high: number, up = 0): RGB => reaches([0, EYE + up, 0], [Math.cos(high), Math.sin(high), 0])

/**
 * The sky in the direction `d`, for a sun that gives 1. The dust does not throw it forward here as it really does: that part is drawn round the sun by the shader itself, or a table of so few numbers would have to hold it.
 */
export function skyAt(d: V3, sun: V3): RGB {
  const from: V3 = [0, EYE, 0], far = out(from, d, TOP), cos = dot(d, sun)
  const air = (3 / (16 * Math.PI)) * (1 + cos * cos), dust = (1 / (4 * Math.PI)) * (1 + 0.6 * cos)
  const sum: [number, number, number] = [0, 0, 0], way: [number, number, number] = [0, 0, 0]
  for (let i = 0; i < STEPS; i++) {
    const u = (i + 0.5) / STEPS, t = far * u * u, dt = (2 * far * u) / STEPS
    const p: V3 = [from[0] + d[0] * t, from[1] + d[1] * t, from[2] + d[2] * t], high = Math.hypot(...p) - EARTH
    if (high < 0) break
    const q = thick(high)
    for (let k = 0; k < 3; k++) way[k]! += q[k]! * dt * 0.5
    const [here, lit] = [left(way), reaches(p, sun)]
    // All the times after the first: as if so much of the light that comes down here came from everywhere.
    const again = 0.055 * Math.min(1, Math.max(0, sun[1] * 3 + 0.35))
    for (let k = 0; k < 3; k++) {
      sum[k]! += here[k as 0] * dt * (lit[k as 0] * (AIRY[k as 0] * q[0] * air + DUST * q[1] * dust) + again * (AIRY[k as 0] * q[0] * [0.75, 0.9, 1][k]! + DUST * q[1] * 0.9) * Math.exp(-high / 12))
      way[k]! += q[k]! * dt * 0.5
    }
  }
  return sum
}
