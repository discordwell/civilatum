import { add, along, atIn, dice, mix3, tube, type RGB } from '../../../deadwatch/ending/mesh'
import { local } from '../../../roll/head'
import { T } from '../../../roll/tuning'
import { ground } from '../../hero/frame'
import { highSeen, turnSeen } from '../../hero/rolls'
import { leanOf } from '../../ride/body'
import { wrap } from '../../ride/tuning'
import { STUFF, type Sink, type State, type V3, type Wheel } from '../../types'
import { edgeAt } from '../gives'

// What still hangs between his tread and the band of cheese on the ground (melts.ts): each string belongs to one place on the tread and one on the ground, is drawn out as the wheel turns away, gets thin in the middle, tears there, and
// both its ends shrink back.

const GOLD: RGB = [1, 0.73, 0.21]
/** Radians of the tread from one string to the next; so far round it pulls one at the most before that gives; and when it tears, as a part of that. */
const EVERY = 0.085, GIVES_AT = [0.8, 1.9] as const, TEARS = 0.7
/** Points along one of them. And nothing hangs at the edges of the gap, where somebody has bitten something off. */
const POINTS = 9, BITTEN = T.wedge + 0.17

export function strings(m: Sink, s: State, r: Wheel, warm: number): void {
  const way = Math.sign(r.v) || 1, R = r.radius, lean = leanOf(r), road = ground(r.at, r.yaw, r.up), turn = turnSeen(r)
  const hub = local(road, [0, R * (Math.cos(lean) * highSeen(r) + Math.abs(Math.sin(lean)) * 0.45), 0], 0, lean), low = Math.min(1, Math.abs(r.lean) * 3), side = Math.sign(r.lean) * 0.38, line = edgeAt(r)
  const first = Math.floor((turn * way) / EVERY), many = Math.ceil(GIVES_AT[1] / EVERY)
  for (let i = first; i > first - many; i--) {
    const own = (k: number): number => dice(i * 7 + k), back = turn * way - i * EVERY, most = (GIVES_AT[0] + (GIVES_AT[1] - GIVES_AT[0]) * own(1) ** 1.5) * (0.55 + 0.45 * warm), u = back / most
    if (back < 0.04 || u >= 1 || (!r.whole && Math.abs(wrap(i * EVERY * way)) < BITTEN)) continue
    const odd = (own(2) - 0.5) * 0.66, lat = odd + (side - odd) * low * 0.85
    const from = atIn(hub, [-Math.sin(back) * R * 0.95 * way, -Math.cos(back) * R * 0.95, lat]), to = atIn(road, [-back * R * way, 0.012, line + odd * (0.8 - 0.5 * low)])
    // Short as they are in a deep bend they would be little flames.
    const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2])
    if (long < 0.1) continue
    const thick = Math.min(1, long / 0.34) * (0.026 + 0.06 * own(3) ** 2) * (0.5 + 0.5 * warm), sags = 0.1 * back * (1 - u) + 0.03, torn = Math.max(0, (u - TEARS) / (1 - TEARS)), mid = 0.35 + 0.3 * own(4)
    const at = (t: number): V3 => add(mix3(from, to, t), road.y, -sags * 5 * t * (1 - t) * (1 - 0.8 * t))
    // Broad where it hangs on, a hair in the middle; torn, each end has a bead at its tip and goes back to where it came from.
    const wide = (t: number): number => thick * (0.2 + 0.5 * (1 - u) + 0.9 * Math.abs(2 * t - 1) ** 4)
    for (const [a, b] of torn ? [[0, mid * (1 - torn)], [1, 1 - (1 - mid) * (1 - torn)]] as const : [[0, 1]] as const) {
      if (Math.abs(b - a) < 0.03) continue
      const points = Array.from({ length: POINTS }, (_, k) => at(a + ((b - a) * k) / (POINTS - 1)))
      tube(m, along(points, (k) => wide(a + (b - a) * k) * (torn ? (k > 0.99 ? 0.1 : 1 + 0.9 * Math.exp(-(((k - 0.86) / 0.1) ** 2))) : 1), road.z), { c: GOLD, segs: 6, stuff: STUFF.gloss })
    }
  }
}
