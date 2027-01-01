import { add, along, atIn, dice, mix3, tube, type RGB } from '../../../deadwatch/ending/mesh'
import { local } from '../../../roll/head'
import { T } from '../../../roll/tuning'
import { ground } from '../../hero/frame'
import { highSeen, turnSeen } from '../../hero/rolls'
import { leanOf } from '../../ride/body'
import { STUFF, type Sink, type State, type V3, type Wheel } from '../../types'
import { edgeAt } from '../gives'

// While the cheese runs (melts.ts) a thread or two hang from each edge of its gap: where that edge has stood on the ground it has stuck there, and is drawn out as the wheel turns away, gets thin in the middle, tears there, and its end
// shrinks back to the wheel. From all round the tread they had been a fringe.

/** Of the cheese itself, a little deeper: orange they had been golf tees. */
const GOLD: RGB = [0.9, 0.7, 0.33]
/** So far round the wheel it pulls a thread before that is gone, and when that tears, as a part of it. */
const PULLS = [1, 1.9] as const, TEARS = 0.6
/** Points along one of them; radians from the middle of the gap to where they hang on, behind where somebody has bitten something off; and where on the tread. */
const POINTS = 10, EDGE = T.wedge + 0.19, WHERE = [-0.2, 0.17] as const

export function strings(m: Sink, s: State, r: Wheel, warm: number): void {
  const way = Math.sign(r.v) || 1, R = r.radius, lean = leanOf(r), road = ground(r.at, r.yaw, r.up), turn = turnSeen(r), once = 2 * Math.PI
  const hub = local(road, [0, R * (Math.cos(lean) * highSeen(r) + Math.abs(Math.sin(lean)) * 0.45), 0], 0, lean), low = Math.min(1, Math.abs(r.lean) * 3), side = Math.sign(r.lean) * 0.38, line = edgeAt(r)
  for (const end of [-1, 1]) for (const [j, where] of WHERE.entries()) {
    // How far that place has turned away since it stood on the ground, and the how manieth time that was.
    const gone = (turn - end * EDGE) * way, nth = Math.floor(gone / once), back = gone - nth * once, own = (k: number): number => dice(nth * 31 + end * 7 + j * 13 + k)
    const most = (PULLS[0] + (PULLS[1] - PULLS[0]) * own(1)) * (0.6 + 0.4 * warm), u = back / most
    if (back < 0.06 || u >= 1 || (j && own(5) > 0.6)) continue
    const odd = where + (own(2) - 0.5) * 0.2, lat = odd + (side - odd) * low * 0.85
    const from = atIn(hub, [-Math.sin(back) * R * 0.97 * way, -Math.cos(back) * R * 0.97, lat]), to = atIn(road, [-back * R * way, 0.01, line + odd * (0.8 - 0.5 * low)])
    const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2])
    if (long < 0.08) continue
    const thick = Math.min(1, long / 0.3) * (0.032 + 0.03 * own(3)), sags = 0.12 * back * (1 - u) + 0.03, torn = Math.max(0, (u - TEARS) / (1 - TEARS)), mid = 0.35 + 0.3 * own(4)
    const at = (t: number): V3 => add(mix3(from, to, t), road.y, -sags * 5 * t * (1 - t) * (1 - 0.8 * t))
    // Broad where it hangs on, a hair in the middle; torn, it has a bead at its tip and goes back to where it came from. (What is left on the ground lies there already: melts.ts.)
    const wide = (t: number): number => thick * (0.14 + 0.42 * (1 - u) + 0.8 * Math.abs(2 * t - 1) ** (t < 0.5 ? 5 : 9)), b = torn ? mid * (1 - torn) : 1
    if (b < 0.03) continue
    const points = Array.from({ length: POINTS }, (_, k) => at((b * k) / (POINTS - 1)))
    tube(m, along(points, (k) => wide(b * k) * (torn ? (k > 0.99 ? 0.1 : 1 + 0.9 * Math.exp(-(((k - 0.86) / 0.1) ** 2))) : 1), road.z), { c: GOLD, segs: 6, stuff: STUFF.gloss })
  }
}
