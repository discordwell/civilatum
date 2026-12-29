import { clamp, ease } from '../../../roll/math'
import { mix3 } from '../../../deadwatch/ending/mesh'
import type { Look, V3 } from '../../types'
import type { Evening } from './evening'

// The sun is the clock: at first 14 degrees up, at the end on the sea. After an evening that was not enough it goes boing.

const NORTH = (10 * Math.PI) / 180
export const HIGH = 14
/** Ticks of the bounce off the sea. */
export const BACK = 120

/** Degrees above the sea. */
export function sunAt(r: Evening, long: number): number {
  const sinks = (HIGH * r.left) / (long * 60)
  if (r.phase !== 'back') return sinks
  // Down onto it, flat, and up again, over its place and back.
  const u = clamp(r.t / BACK)
  return u < 0.12 ? -1.6 * ease(u / 0.12) : HIGH * (1 + 0.16 * Math.sin((u - 0.12) * 9) * (1 - u)) * ease((u - 0.12) / 0.45) - 1.6 * (1 - ease((u - 0.12) / 0.2))
}
const TOP: V3 = [0.42, 0.36, 0.78], LOW: V3 = [1, 0.62, 0.36], LATE = { top: [0.29, 0.2, 0.6] as V3, low: [1, 0.44, 0.3] as V3 }
export function light(r: Evening, long: number): Look {
  const a = (sunAt(r, long) * Math.PI) / 180
  const late = ease(1 - clamp(sunAt(r, long) / (HIGH * 0.7)))
  return { weather: { disc: [Math.cos(a) * Math.cos(NORTH), Math.sin(a), -Math.cos(a) * Math.sin(NORTH)], top: mix3(TOP, LATE.top, late), low: mix3(LOW, LATE.low, late) } }
}
