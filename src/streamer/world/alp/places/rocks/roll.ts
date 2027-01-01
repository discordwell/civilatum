import { bursts } from '../../../hero/snowed'
import { say } from '../../../ride/moments'
import type { Site, Wheel } from '../../../types'

// Wet snow sticks. The further he rolls in it the larger his cheese gets, with him running on top of it, until it meets a stone and is a cheese again. How it looks is hero/snowed.ts.

const R = {
  /** So much thicker for each metre in the snow, at most so thick; and so much of it goes again on turf and earth. */
  grows: 0.042, most: 1.6, wears: 0.01,
  /** Thinner than this it only crumbles off. */
  bursts: 0.16,
} as const
/** Off with it: he stands as high as before, and drops the rest of the way. */
function off(r: Wheel): void {
  r.radius -= r.snow ?? 0
  r.snow = 0
}
export function snowball(site: Site): void {
  site.actor<{ burst: number; thick: number; at: readonly [number, number, number] }>({
    id: 'rocks.snowball', at: [156, 110, -304], wakes: 300, seen: 300,
    begin: () => ({ burst: -999, thick: 0, at: [0, 0, 0] }),
    step(me, s) {
      const r = s.ride
      if (r.kind !== 'wheel') return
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
      } else {
        const less = Math.min(snow, go * R.wears)
        r.snow = snow - less
        r.radius -= less
        if (r.snow < 0.012) off(r)
      }
    },
    draw(me, sink, s) { bursts(sink, me.at, me.thick, (s.tick - me.burst) / 60, me.burst) },
  })
}
