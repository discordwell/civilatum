import { clamp, dice } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride/moments'
import type { State, World } from '../../types'
import { HALT } from '../eyes'
import { justThere } from '../lift'
import { secs, type Cursor } from './state'

// It takes hold of the scroll bar and pulls: twice a little, to see whether it goes, and then one, two, three, four, five. With each notch the ground runs away under him, and he
// has to run with it.

/** When each pull begins, how many metres the ground runs in it, and how long that takes. */
const PULLS: readonly (readonly [at: number, far: number, long: number])[] = [[0.72, 0.7, 0.16], [1.1, 0.7, 0.16], ...[0, 1, 2, 3, 4].map((i) => [1.55 + i * 0.86, 9.5, 0.42] as const)]
const LITTLE = 2, HARD = PULLS.length - LITTLE
/** Seconds until the ground stands again. */
export const RUNS = 1.55 + HARD * 0.86
/** How far the ground has run after so many seconds, and how far it does in all. */
export const ran = (t: number): number => PULLS.reduce((sum, [at, far, long]) => sum + far * (1 - (1 - clamp((t - at) / long)) ** 2.4), 0)
export const FAR = ran(RUNS)

export function scroll(me: Cursor, s: State): void {
  me.scroll = { since: s.tick }
}
export function stepScroll(me: Cursor, s: State, w: World): void {
  const m = me.scroll
  if (!m) return
  const t = secs(s, m.since)
  // While somebody gets off he stands, and the ground under him too.
  if (t > RUNS || justThere(w, s, HALT)) return void (me.scroll = null)
  const r = s.ride
  if (r.kind !== 'wheel' || s.fall || s.held || s.rail) return
  const i = PULLS.findIndex(([at]) => s.tick === m.since + Math.round(at * 60)), n = i - LITTLE
  if (i >= 0 && n < 0) say(s, 'tick', 1, r.at, 0.4 + i * 0.3)
  else if (i >= 0) {
    say(s, 'scrolls', 3, r.at, (n + 1) / HARD)
    // Pulled out from under him it sets him leaning, to the other side each time.
    r.leanV += (n % 2 ? 1 : -1) * (0.75 + 0.3 * dice(m.since + n))
  }
  const by = ran(t) - ran(t - 1 / 60)
  if (by <= 0) return
  // The way he faces: he can still steer.
  r.at = [r.at[0] + Math.cos(r.yaw) * by, r.at[1], r.at[2] - Math.sin(r.yaw) * by]
  r.turn += by / r.radius
  // The ground is under him all the way.
  const y = r.air ? undefined : w.solid.under(r.at[0], r.at[1] + 1.2, r.at[2])?.y
  if (y !== undefined && y > r.at[1] - 1.2) r.at = [r.at[0], y, r.at[2]]
}
