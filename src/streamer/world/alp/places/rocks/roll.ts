import { THAWS } from '../../../hero/snowed'
import { say } from '../../../ride/moments'
import type { Site, State, V3, Wheel } from '../../../types'
import { PATH, ROOF, type Ground } from './plan'

// Wet snow sticks. Once round in it and his cheese has a crust on, and it is no larger for it (two art directors, 2027-01-02: blocks of it had propped the wheel up). Out in the grass of June that breaks off in a turn, and a knock has a good part of it off at once; what is packed in the dents is gone in six seconds.
// Where it lies on the wheel and when it comes off is hero/snowed.ts, how it looks draw/alp/wax.ts.

/** Metres he rolls until there is all of it, one turn of his wheel; ticks from one knock that counts to the next, how much snow there has to be for one, and how much of it goes. */
const R = { takes: 8, again: 36, least: 0.2, knocks: 0.16 } as const
/** When a piece was knocked off last. */
interface Me { knocked: number }
/** So far below its skin he is in it, and there is nothing in it: whoever has got there comes up again. Not under the roof over the path. */
const DEEP = 1.3
const buried = (top: Ground, [x, y, z]: V3): number | null => {
  const high = top(x, z)
  if (high - y < DEEP) return null
  const p = PATH.near(x, z)
  return p.s > ROOF.from - 2 && p.s < ROOF.to + 2 && p.aside > -8.8 ? null : high
}
export function snowball(site: Site, top: Ground): void {
  /** One tick of it. */
  const sticks = (me: Me, s: State, r: Wheel): void => {
    const up = s.fall || s.rail || s.held || !(r.at[2] < -258 && r.at[0] > 60) ? null : buried(top, r.at)
    if (up !== null && up > site.land(r.at[0], r.at[2])) {
      r.at = [r.at[0], up + 0.1, r.at[2]]
      Object.assign(r, { vy: 4.5, air: 1, lean: 0, leanV: 0, help: 60 })
      say(s, 'crump', 3, r.at, 0.7, 'snow')
    }
    const snow = r.snow ?? 0
    if (s.fall || s.rail || s.held) return void (snow && (r.snow = 0))
    if (r.floor === 'snow' && !r.air) return void (r.snow = Math.min(1, snow + Math.abs(r.v) / 60 / R.takes))
    if (!snow) return
    const hit = s.tick - me.knocked > R.again && snow > R.least && ((!r.air && (r.floor === 'stone' || r.floor === 'wood')) || s.moments.some((m) => m.tick >= s.tick - 1 && (m.kind === 'bump' || m.kind === 'land')))
    if (hit) {
      me.knocked = s.tick
      say(s, 'crump', 2, r.at, 0.3 + 0.38 * snow, 'snow')
    }
    r.snow = Math.max(0, snow - 1 / THAWS / 60 - (hit ? R.knocks : 0))
  }
  site.actor<Me>({
    id: 'rocks.snowball', at: [156, 110, -304], wakes: 1e4, seen: 300,
    begin: () => ({ knocked: -R.again }),
    step(me, s) { if (s.ride.kind === 'wheel') sticks(me, s, s.ride) },
    draw() {},
  })
}
