import { clamp, dice } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride/moments'
import type { State, World } from '../../types'
import { secs, type Cursor } from './state'

// It takes hold of the page and pulls: one, two, three, four, as a finger does on a wheel. The ground runs away under him, and he has to run with it.

/** Seconds a pull lasts, from one to the next, how far the ground runs in one, and how many there are. */
export const PULL = { long: 0.42, every: 0.86, far: 9.5, n: 5 }
/** Where in a pull it is `t` seconds after the first began: how many are done, and how far this one is, 0 to 1. */
export function pulling(t: number): { n: number; u: number } {
  const n = Math.floor(t / PULL.every)
  return { n, u: clamp((t - n * PULL.every) / PULL.long) }
}
const gone = (u: number): number => 1 - (1 - u) ** 2.4

export function scroll(me: Cursor, s: State): void {
  me.scroll = { since: s.tick, yaw: s.ride.yaw, n: 0 }
}
export function stepScroll(me: Cursor, s: State, w: World): void {
  const m = me.scroll
  if (!m) return
  const t = secs(s, m.since)
  if (t > PULL.every * PULL.n) return void (me.scroll = null)
  const [a, b] = [pulling(t - 1 / 60), pulling(t)]
  const r = s.ride
  if (r.kind !== 'wheel' || s.fall || s.held || s.rail) return
  if (t === 0 || b.n > a.n) {
    say(s, 'scrolls', 3, r.at, b.n / PULL.n)
    // Pulled out from under him it sets him leaning, to the other side each time.
    r.leanV += (b.n % 2 ? 1 : -1) * (0.75 + 0.3 * dice(m.since + b.n))
  }
  const by = PULL.far * (gone(b.u) - (b.n > a.n || t === 0 ? 0 : gone(a.u)))
  if (by <= 0) return
  // The way he faces: he can still steer.
  r.at = [r.at[0] + Math.cos(r.yaw) * by, r.at[1], r.at[2] - Math.sin(r.yaw) * by]
  r.turn += by / r.radius
  // The ground is under him all the way.
  const y = r.air ? undefined : w.solid.under(r.at[0], r.at[1] + 1.2, r.at[2])?.y
  if (y !== undefined && y > r.at[1] - 1.2) r.at = [r.at[0], y, r.at[2]]
}
