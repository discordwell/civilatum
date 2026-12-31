import { dice, mix3, type RGB } from '../../../deadwatch/ending/mesh'
import { blots, clamp, rise } from '../../land/noise'
import { CANNON, edge, LIP, LOOP } from './plan'

// The colour of the lot's ground, for bare.ts: the island has it before anything stands there. What lies on it: floor.ts.

// (With less red in it than one would think: the last of the sun lies on it, and on a grey floor that is violet.)
const warm: RGB = [0.45, 0.57, 0.64], sandy: RGB = [0.62, 0.62, 0.56]
export const plum: RGB = [0.3, 0.42, 0.52], night: RGB = [0.2, 0.29, 0.39], soot: RGB = [0.13, 0.18, 0.25]

/** Where wheels go: they have polished it pale. */
const WORN: readonly (readonly [ax: number, az: number, bx: number, bz: number, wide: number])[] = [
  [158, -150, 182, -150, 5], [209, -150, 230, -150, 5], [150, -140.5, 236, -140.5, 3.4], [146, -114, 163, -134, 5], [163, -134, 176, -140, 4.5], [158, LOOP.z0, 188, LOOP.z0, 3.4], [204, LOOP.z1, 228, LOOP.z1, 3.4],
  [219, -148, 219, -162, 3.6], [219, -162, 196, -174, 3.6], [180, -183, 176, -154, 3.6],
]
const toLine = (x: number, z: number, [ax, az, bx, bz]: readonly number[]): number => {
  const [u, v] = [bx! - ax!, bz! - az!], t = clamp(((x - ax!) * u + (z - az!) * v) / (u * u + v * v))
  return Math.hypot(x - ax! - u * t, z - az! - v * t)
}
/** The asphalt's colour. */
export function asphalt(x: number, z: number): RGB {
  // Laid in lanes, one each summer; and mottled.
  const lane = Math.floor((x * 0.96 + z * 0.28) / 13), old = dice(lane * 17 + 3)
  let c = mix3(plum, night, clamp(0.12 + 0.5 * old + 0.42 * blots(x / 23, z / 23, 4)))
  c = mix3(c, warm, 0.62 * WORN.reduce((most, w) => Math.max(most, 1 - rise(w[4] * 0.45, w[4] * 1.25, toLine(x, z, w))), 0))
  c = mix3(c, soot, 0.8 * (1 - rise(5.4, 10, Math.hypot(x - CANNON.x, z - CANNON.z) + 1.6 * blots(x / 5, z / 5, 8))))
  // Out of the corner the wind has not got it.
  const e = edge(x, z), corner = Math.max(0, Math.hypot((x - 194) / 60, (z + 152) / 54) - 0.72) / 0.28
  c = mix3(c, sandy, clamp(rise(-13, 1, e + 5 * blots(x / 9, z / 9, 9)) * (0.25 + 0.75 * clamp(corner))) * 0.85)
  return e > LIP - 1 ? night : c
}
