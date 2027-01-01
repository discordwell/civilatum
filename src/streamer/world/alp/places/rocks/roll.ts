import { bursts } from '../../../hero/snowed'
import { say } from '../../../ride/moments'
import type { Site, State, V3, Wheel } from '../../../types'
import { PATH, ROOF, type Ground } from './plan'

// Wet snow sticks. The further he rolls in it the larger his cheese gets, with him running on top of it, until it meets a stone and is a cheese again. How it looks is hero/snowed.ts.

const R = {
  /** So much thicker for each metre in the snow, at most so thick; and so much of it goes again on turf and earth. */
  grows: 0.075, most: 1.6, wears: 0.01,
  /** Thinner than this it only crumbles off. */
  bursts: 0.16,
} as const
/** `on`: how much snow was on it in the last tick; `burst`: when it has come off, how much that was, and where. */
interface Me { burst: number; thick: number; at: V3; on: number }
/** Off with it: he stands as high as before, and drops the rest of the way. */
function off(r: Wheel): void {
  r.radius -= r.snow ?? 0
  r.snow = 0
}
/** So far below its skin he is in it, and there is nothing in it: whoever has got there comes up again. Not under the roof over the path. */
const DEEP = 1.3
const buried = (top: Ground, [x, y, z]: V3): number | null => {
  const high = top(x, z)
  if (high - y < DEEP) return null
  const p = PATH.near(x, z)
  return p.s > ROOF.from - 2 && p.s < ROOF.to + 2 && p.aside > -7.2 ? null : high
}
export function snowball(site: Site, top: Ground): void {
  /** One tick of it. */
  const sticks = (me: Me, s: State, r: Wheel): void => {
    const up = s.fall || s.rail || s.held || !(r.at[2] < -258 && r.at[0] > 60) ? null : buried(top, r.at)
    if (up !== null && up > site.land(r.at[0], r.at[2])) {
      r.at = [r.at[0], up + 0.1, r.at[2]]
      Object.assign(r, { vy: 4.5, air: 1, lean: 0, leanV: 0, help: 60 })
      Object.assign(me, { burst: s.tick, thick: 0.4, at: [r.at[0], up + 0.8, r.at[2]] })
      say(s, 'crump', 3, r.at, 0.7, 'snow')
    }
    const snow = r.snow ?? 0
    if (snow && (s.fall || s.rail || s.held)) return off(r)
    if (r.air || s.fall || s.rail) return
    const go = Math.abs(r.v) / 60
    if (r.floor === 'snow') {
      const more = Math.min(R.most - snow, go * R.grows)
      r.snow = snow + more
      r.radius += more
      return
    }
    if (!snow) return
    const hit = r.floor === 'stone' || r.floor === 'wood' || s.moments.some((m) => m.tick >= s.tick - 1 && m.kind === 'bump')
    if (hit && snow > R.bursts) {
      Object.assign(me, { burst: s.tick, thick: snow, at: [r.at[0], r.at[1] + r.radius, r.at[2]] })
      say(s, 'crump', 3, r.at, Math.min(1, 0.4 + snow * 0.5), 'snow')
      off(r)
      r.vy = 1.5
      r.air = 1
      return
    }
    const less = Math.min(snow, go * R.wears)
    r.snow = snow - less
    r.radius -= less
    if (r.snow < 0.012) off(r)
  }
  site.actor<Me>({
    id: 'rocks.snowball', at: [156, 110, -304], wakes: 1e4, seen: 300,
    begin: () => ({ burst: -999, thick: 0, at: [0, 0, 0], on: 0 }),
    step(me, s) {
      const r = s.ride
      if (r.kind !== 'wheel') return
      // Whoever is put back, thrown or lifted gets a new wheel as large as the one he had, and nobody there knows that some of that was snow: three times put back, and his cheese had been two and a half metres for good (2027-01-01).
      if (me.on && !r.snow) r.radius -= me.on
      sticks(me, s, r)
      me.on = r.snow ?? 0
    },
    draw(me, sink, s) { bursts(sink, me.at, me.thick, (s.tick - me.burst) / 60, me.burst) },
  })
}
