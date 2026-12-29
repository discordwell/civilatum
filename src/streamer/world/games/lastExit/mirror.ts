// The mirror, top right above the streamer's face: the family's stage. An eye behind the windscreen looks back into the car.
import { atIn } from '../../../deadwatch/ending/mesh'
import { frameOf } from '../../ride/cars'
import type { Car, Look, State } from '../../types'
import type { Trip } from './state'

/** Where it hangs in a picture `w` wide, in CSS pixels. Below 500 there is none. */
export function mirrorOf(r: Trip, s: State, w: number): { x: number; y: number; w: number; h: number } | null {
  if (w < 500 || r.phase === 'pack' || r.stopped_ || (r.phase === 'end' && !r.chase)) return null
  const wide = Math.round(w * 0.28), t = (s.tick - r.since) / 60
  // It comes down once they sit in the car.
  const down = r.phase === 'out' ? Math.min(1, Math.max(0, (t - 1.1) / 0.3)) : 1
  if (!down) return null
  return { x: w - wide - 14, y: Math.round(14 - (1 - down) * (wide / 3.3 + 24)), w: wide, h: Math.round(wide / 3.3) }
}
export function inset(r: Trip, s: State, w: number): Look['inset'] {
  const box = mirrorOf(r, s, w)
  if (!box) return null
  const f = frameOf(s.ride as Car)
  return { x: box.x + 2, y: box.y + 2, w: box.w - 4, h: box.h - 4, eye: { at: atIn(f, [5.1, 3.6, 0.05]), aim: atIn(f, [-1, 2.98, 0]), up: f.y, wide: 0.4 } }
}
