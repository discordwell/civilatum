import { add, clamp, dice, mix3, mul, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { soft } from '../../../fx/memory'
import { rise } from '../../../land/noise'
import type { Actor, State, Weather } from '../../../types'
import { lightAt } from '../../hours'
import { EAST, GROUND, HATCH, HOLE, HOUSE, NORTH, SOUTH, WEST, WINDOW } from './plan'

// The light of this place. In the house it is dim and warm, and through every gap between two boards comes a blade of sun with dust in it. In the yard the dust that they have stirred up hangs in the first light.

const hourOf = (s: State): number => (s.game as { hour?: number } | null)?.hour ?? 0
/** How far he is in the house, 0 to 1. */
export function inside([x, y, z]: V3): number {
  if (y < HOUSE.floor - 1.5 || y > HOUSE.floor + 13) return 0
  return rise(SOUTH + 1.5, SOUTH - 3.5, z) * rise(EAST + 1.5, EAST - 3.5, x) * rise(NORTH - 1, NORTH + 1, z) * rise(WEST - 1, WEST + 1, x)
}
export function dim(s: State): Partial<Weather> | null {
  const u = inside(s.ride.at)
  if (u < 0.01) return null
  // (A third more than it was: along the nests one had seen nothing but his helmet.)
  const { shade, glow } = lightAt(hourOf(s)).light
  return { shade: mix3(shade!, [shade![0] * 1.42, shade![1] * 1.14, shade![2] * 0.86], u), glow: mix3(glow!, [glow![0] * 1.5, glow![1] * 1.4, glow![2] * 1.25], u) }
}
interface Gap { at: V3; n: V3; r: number; high: number }
const GAPS: readonly Gap[] = [
  { at: [EAST, (WINDOW.sill + WINDOW.top) / 2, WINDOW.z], n: [1, 0, 0], r: 1.9, high: 5 }, { at: [HATCH.x, HOUSE.floor + 4, SOUTH], n: [0, 0, 1], r: 2, high: 5.4 },
  { at: [(HOLE.x0 + HOLE.x1) / 2, 46.8, (HOLE.z0 + HOLE.z1) / 2], n: [0, 0.89, 0.45], r: 2.1, high: 0.5 },
  ...Array.from({ length: 9 }, (_, i): Gap => ({ at: [WEST + 7.5 + i * 2.9 + 0.5 * dice(i), HOUSE.floor + 5, SOUTH], n: [0, 0, 1], r: 0.2, high: 7.6 })),
  ...Array.from({ length: 5 }, (_, i): Gap => ({ at: [EAST, HOUSE.floor + 4.6, NORTH + 2 + i * 5.3 - (i > 1 ? 1.6 : 0)], n: [1, 0, 0], r: 0.2, high: 7 })),
]
const DUST: RGB = [1, 0.85, 0.63]
export const shafts: Actor<{ on: true }> = {
  id: 'hens.shafts', at: [HOUSE.x, HOUSE.floor, HOUSE.z], wakes: 60, seen: 60,
  begin: () => ({ on: true }),
  step() {},
  // The day comes down through the hole in the roof, whether the sun does or not: it lies on the straw before the nests, and what looks out of those has it on its face.
  lights(_me, s) {
    const u = inside(s.ride.at) * (1 - lightAt(hourOf(s)).night)
    return u < 0.02 ? [] : [{ at: [(HOLE.x0 + HOLE.x1) / 2 - 3, HOUSE.floor + 0.2, (HOLE.z0 + HOLE.z1) / 2 - 7], r: 12, high: 14, hue: [0.98 * u, 0.9 * u, 0.74 * u], air: 0.06 * u }]
  },
  draw(_me, _sink, s) {
    const u = inside(s.ride.at), sun = lightAt(hourOf(s)).light.sun!, night = lightAt(hourOf(s)).night, t = s.tick / 60
    if (u < 0.02 || night > 0.4) return
    for (const [i, g] of GAPS.entries()) {
      const into = g.n[0] * sun[0] + g.n[1] * sun[1] + g.n[2] * sun[2]
      if (into < 0.06) continue
      // The one by the window lies across his way, and half as thick nobody had seen it (an art director, 2027-01-01). Behind whoever comes in by the hatch its own would be a fog before the lens.
      // (Five of them, one over the other, had been milk over his face and all of the picture as soon as the lens came near: two art directors, 2027-01-02. What keeps a beam off his face and out of the lens is the painter's: draw/puffs.ts.)
      const wide = g.r > 1, n = wide ? 2 : 3, thick = !i ? 0.3 : wide ? 0.2 : 0.3
      for (let k = 0; k < n; k++) {
        const y = g.at[1] + (((k + 0.5) / n) * 2 - 1) * g.high * 0.5, from: V3 = [g.at[0], y, g.at[2]], long = Math.min((y - HOUSE.floor) / Math.max(sun[1], 0.05), 27)
        const breath = 1 + 0.25 * Math.sin(t * 0.7 + i * 2.3 + k) + 0.14 * Math.sin(t * 1.9 + i)
        soft({ at: add(from, sun, -long / 2), size: wide ? g.r * 1.25 : 0.42, tint: DUST, thick: thick * u * breath * clamp(into * 1.8) * (1 - night), odd: dice(i * 3 + k), way: mul(sun, -long / 2), kind: 'beam' })
      }
    }
    // And what floats in it.
    for (let i = 0; i < 40; i++) {
      const g = GAPS[i % GAPS.length]!, into = g.n[0] * sun[0] + g.n[2] * sun[2]
      if (into < 0.06) continue
      const d = 1 + 17 * ((dice(i * 3) + t * 0.004) % 1), y = g.at[1] + (dice(i * 5) - 0.5) * g.high * 0.8
      soft({ at: [g.at[0] - sun[0] * d + 0.5 * Math.sin(t * 0.3 + i), y - sun[1] * d + 0.4 * Math.sin(t * 0.23 + i * 2), g.at[2] - sun[2] * d + g.r * (dice(i * 7) - 0.5) + 0.4 * Math.cos(t * 0.27 + i)], size: 0.05 + 0.05 * dice(i), tint: [1, 0.92, 0.72], thick: 0.9 * u * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 4)), odd: dice(i) })
    }
  },
}
/** Banks of dust over the yard: soft, low, and only where the sun is still low as well. */
export const haze: Actor<{ on: true }> = {
  id: 'hens.haze', at: [-140, GROUND, 114], wakes: 160, seen: 160,
  begin: () => ({ on: true }),
  step() {},
  draw(_me, _sink, s) {
    // (By the hour and not by how high the sun stands: that is low all day long now, and the dust had hung in the shade under the house at noon.)
    const h = hourOf(s), low = Math.max(1 - rise(0.06, 0.24, h), rise(0.46, 0.57, h)), t = s.tick / 60, out = 1 - inside(s.ride.at)
    if (low * out < 0.05 || lightAt(hourOf(s)).night > 0.3) return
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4, d = 5 + 22 * Math.sqrt(dice(i * 3)), x = -136 + Math.cos(a) * d + 3 * Math.sin(t * 0.06 + i), z = 114 + Math.sin(a) * d * 0.7 + 2 * Math.cos(t * 0.05 + i * 2)
      soft({ at: [x, GROUND + 1.2 + 2.6 * dice(i * 7), z], size: 4.5 + 4 * dice(i * 5), tint: [1, 0.74, 0.42], thick: 0.34 * low * out * (0.75 + 0.25 * Math.sin(t * 0.3 + i)), odd: dice(i) })
    }
  },
}
