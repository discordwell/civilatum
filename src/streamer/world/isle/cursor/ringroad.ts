import { along, LONG, whereOn } from '../../places/ring/road'
import type { State, V3, World } from '../../types'
import type { Chase } from './state'

// The ring road as he sees it who is on it: so many metres ahead of him, and so many to his right, whichever way round he goes.

export interface On { at: V3; yaw: number }
/** `ahead` of where he is now, on the road or the ground beside it, holes or not. */
export function onRing(w: World, c: Pick<Chase, 's' | 'way'>, ahead: number, right: number): On {
  const p = along(c.s + c.way * ahead, right * c.way)
  // From below any bridge or roof over it.
  const y = w.land.y[Math.round((p.z + w.land.half) / w.land.cell) * w.land.side + Math.round((p.x + w.land.half) / w.land.cell)]!
  const g = w.solid.under(p.x, y + 1.6, p.z)?.y
  return { at: [p.x, g !== undefined && g > y - 3 ? g : y, p.z], yaw: c.way > 0 ? p.yaw : p.yaw + Math.PI }
}
/** Where he is on it, and which way he goes; null if he is not on it. */
export function isOn(s: State, wide = 6): { s: number; way: 1 | -1; side: number } | null {
  const [x, , z] = s.fall?.him.at ?? s.ride.at
  const q = whereOn(x, z)
  if (Math.abs(q.side) > wide) return null
  const way = Math.cos(along(q.s).yaw - s.ride.yaw) >= 0 ? 1 : -1
  return { s: q.s, way, side: q.side * way }
}
/** From one place on it to another, the shorter way: above 0 clockwise. */
export const gap = (a: number, b: number): number => ((b - a + LONG * 1.5) % LONG) - LONG / 2
/** Firm ground from there to there, and no bridge: under that is a river, and what is set down or cut out there is down in it. */
export function firmAt(w: World, c: Pick<Chase, 's' | 'way'>, from: number, to: number): boolean {
  let last: number | null = null
  for (let d = from; d <= to; d += 2) {
    const [x, y, z] = onRing(w, c, d, 0).at
    if (y < 1.4 || (last !== null && Math.abs(y - last) > 1.1) || (w.solid.under(x, y + 9, z)?.y ?? y) > y + 1.2) return false
    last = y
  }
  return true
}
/** Where nothing of the road can be taken away: in the car wash, and under the folders that stand over it. */
const SHUT: readonly (readonly [from: number, to: number])[] = [[428, 482]]
/** Where somebody lies or stands on it. */
const BUSY: readonly (readonly [from: number, to: number])[] = [[240, 252], [855, 865], [440, 470]]
const touches = (list: typeof SHUT, c: Pick<Chase, 's' | 'way'>, from: number, to: number): boolean => {
  const [mid, half] = [(from + to) / 2, (to - from) / 2]
  return list.some(([a, b]) => Math.abs(gap((a + b) / 2, (((c.s + c.way * mid) % LONG) + LONG) % LONG)) < (b - a) / 2 + half)
}
export const shutAt = (c: Pick<Chase, 's' | 'way'>, from: number, to: number): boolean => touches(SHUT, c, from, to)
export const busyAt = (c: Pick<Chase, 's' | 'way'>, from: number, to: number): boolean => touches(BUSY, c, from, to)
