import type { State, Weather } from '../../types'
import { TINT } from './course'
import { under } from './eye'
import type { Run } from './run'

// A day on the trail is twelve hours of nine seconds. The sun does not move: it jumps, and every shadow and every colour with it.

/** Overhead and at the horizon, what the light paints, what lies in the shadow. */
type Hour = Pick<Weather, 'top' | 'low' | 'glow' | 'shade'>
const DAWN: Hour = { top: TINT.sky, low: TINT.rose, glow: [1, 0.96, 0.9], shade: [0.6, 0.5, 0.75] }
const DAY: Hour = { top: TINT.sky, low: TINT.ice, glow: [1, 1, 1], shade: [0.6, 0.6, 0.72] }
const DUSK: Hour = { top: TINT.purple, low: TINT.orange, glow: [1, 0.86, 0.72], shade: [0.55, 0.42, 0.62] }
const NIGHT: Hour = { top: TINT.black, low: TINT.blue, glow: [0.72, 0.76, 1.05], shade: [0.4, 0.4, 0.75] }

const made = new Map<number, Partial<Weather>>()
/** The light of an hour, 0 to 12. */
export function lightAt(hour: number): Partial<Weather> {
  let w = made.get(hour)
  if (w) return w
  const h = hour < 2 ? DAWN : hour < 10 ? DAY : hour < 12 ? DUSK : NIGHT
  // From behind him to where he goes, and always on his left, where one looks from; at night the moon stands there.
  const a = hour < 12 ? 0.35 + (hour / 11) * (Math.PI - 0.6) : 1.1
  const sun = [Math.cos(a) * 0.85, Math.max(0.42, Math.sin(a) * 0.95), 0.72] as const
  w = { ...h, sun, haze: [150, 560], clouds: hour < 12 ? 0.35 : 0 }
  // The last two hours it lies on the end of the trail.
  if (hour >= 9 && hour < 12) w.disc = [-1, [0.34, 0.2, 0.075][hour - 9]!, 0.02]
  made.set(hour, w)
  return w
}
/** riverFloor, with the eye down there as well: blue, and one does not see far. */
const DEEP: Partial<Weather> = {
  top: TINT.sky, low: TINT.blue, glow: [0.86, 0.98, 1.05], shade: [0.42, 0.55, 0.9], sun: [0.3, 0.9, 0.3], haze: [14, 62], clouds: 0,
}
export const light = (r: Run, s: State): Partial<Weather> => (under(s) ? DEEP : lightAt(r.hour))
