import { PIECES, THICKEST } from '../../../hero/snowed'
import { say } from '../../../ride/moments'
import type { Site, State, V3, Wheel } from '../../../types'
import { PATH, ROOF, type Ground } from './plan'

// Wet snow sticks. Once round in it and his cheese has a coat on, and it stays a cheese: no thicker than an eighth of it, for at a metre and a half he had been a mouse on a potato (two art directors, 2027-01-01). Out in the grass of June it is gone in six seconds, piece by piece, and a knock has
// the next one off at once. How it lies on the wheel and comes off it is hero/snowed.ts, how it looks draw/alp/snowed.ts.

/** Metres he rolls until it is as thick as it gets; seconds until it has thawed; ticks from one knock that counts to the next, and how much snow there has to be for one. */
const R = { takes: 7, thaws: 6, again: 36, least: 0.05 } as const
/** `on`: how much snow was on it in the last tick; `knocked`: when a piece came off last. */
interface Me { on: number; knocked: number }
/** All of it: he stands as high as before, and drops the rest of the way. */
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
    if (snow && (s.fall || s.rail || s.held)) return off(r)
    if (s.fall || s.rail) return
    if (r.floor === 'snow' && !r.air) {
      const more = Math.min(THICKEST - snow, (Math.abs(r.v) / 60 / R.takes) * THICKEST)
      r.snow = snow + more
      r.radius += more
      return
    }
    if (!snow) return
    const hit = s.tick - me.knocked > R.again && snow > R.least && ((!r.air && (r.floor === 'stone' || r.floor === 'wood')) || s.moments.some((m) => m.tick >= s.tick - 1 && (m.kind === 'bump' || m.kind === 'land')))
    if (hit) {
      me.knocked = s.tick
      say(s, 'crump', 2, r.at, 0.3 + 1.6 * snow, 'snow')
    }
    const less = Math.min(snow, THICKEST / R.thaws / 60 + (hit ? THICKEST / PIECES : 0))
    r.snow = snow - less
    r.radius -= less
    if (r.snow < 0.004) off(r)
  }
  site.actor<Me>({
    id: 'rocks.snowball', at: [156, 110, -304], wakes: 1e4, seen: 300,
    begin: () => ({ on: 0, knocked: -R.again }),
    step(me, s) {
      const r = s.ride
      if (r.kind !== 'wheel') return
      // Whoever is put back, thrown or lifted gets a new wheel as large as the one he had, and nobody there knows that some of that was snow: three times put back, and his cheese had been two and a half metres for good (2027-01-01).
      if (me.on && !r.snow) r.radius -= me.on
      sticks(me, s, r)
      me.on = r.snow ?? 0
    },
    draw() {},
  })
}
