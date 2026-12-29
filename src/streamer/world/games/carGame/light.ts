import { add, mix3 } from '../../../deadwatch/ending/mesh'
import { ease } from '../../../roll/math'
import { heart } from '../../ride/cars'
import type { Car, Eye, Look, State, V3, Weather, World } from '../../types'
import { going, type Rules } from './state'
import { evening, lowSun, SUN, type SunNow } from './sun'

// The light: noon, as long as the SUN hangs there; red and low while it is after him; and a mirror, to see it in.

const UP: V3 = [0, 1, 0]

/** Where the mirror hangs in a picture so many pixels wide: over the road, right of the middle. */
export const mirrorAt = (wide: number) => ({ x: Math.round(wide * 0.5), y: Math.round(wide * 0.026), w: Math.round(wide * 0.27), h: Math.round(wide * 0.107) })
const AFTER: readonly string[] = ['rolls', 'leaps']
/** It is only hung up while something comes after him that one does not see anyhow, and where there is room for it. */
export const mirrored = (r: Rules, s: State, wide: number): boolean => {
  const me = s.cast[SUN] as SunNow | undefined
  return wide >= 420 && !!me && !me.hunts && !r.drops && AFTER.includes(me.how) && (r.scene === 'drive' || r.scene === 'hole' || r.scene === 'flat') && !s.bugs.includes('cameraStuck')
}

/** The sky hangs its own clouds in this game, and the sun is a lamp somebody turns on him when he has won. */
export function look(r: Rules, s: State, _w: World, wide = 0): Look {
  const weather: Partial<Weather> = { clouds: 0, disc: [0.01, -1, 0] }
  const me = s.cast[SUN] as SunNow | undefined
  const low = evening(me, s.tick)
  if (low && me) {
    // The lamp is on the ground behind him now, and it is red.
    const day = { top: [0.498, 0.663, 0.906], low: [0.827, 0.898, 0.973], glow: [1.08, 1.04, 0.97], shade: [0.72, 0.7, 0.74] } as const
    const red = { top: [0.47, 0.42, 0.72], low: [1, 0.66, 0.45], glow: [1.24, 0.86, 0.6], shade: [0.62, 0.5, 0.7] } as const
    for (const k of ['top', 'low', 'glow', 'shade'] as const) Object.assign(weather, { [k]: mix3(day[k], red[k], low) })
    const to = lowSun(me)
    Object.assign(weather, { sun: mix3([-0.48, 0.76, 0.44], to, low) })
  }
  if (r.scene === 'won' && !low) {
    const k = ease((s.tick - r.since - 6) / 46), a = 2.4 + (0.62 - 2.4) * k
    Object.assign(weather, { sun: [Math.cos(a) * 0.66, 0.75 - 0.12 * k, Math.sin(a) * 0.66] })
  }
  if (!mirrored(r, s, wide)) return { style: 'card', weather }
  const { yaw } = going(s), h = heart(s.ride as Car)
  const back: V3 = [-Math.cos(yaw), 0, Math.sin(yaw)]
  const eye: Eye = { at: add(add(h, UP, 2), back, 1.5), aim: add(add(h, UP, 2.6), back, 20), up: UP, wide: 0.62 }
  return { style: 'card', weather, inset: { eye, ...mirrorAt(wide) } }
}
