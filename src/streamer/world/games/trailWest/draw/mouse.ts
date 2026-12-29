import { atIn, dot, mul, sub, type Frame, type Sink } from '../../../../deadwatch/ending/mesh'
import { clamp, ease } from '../../../../roll/math'
import { pair, standing } from '../../../../roll/pose'
import { at, lathe, puff, sides } from '../../../../roll/props/kit'
import { mouse as him } from '../../../hero/mouse'
import type { Car, Shot, State } from '../../../types'
import { ROUND } from '../float'
import { ducks } from '../river'
import { WEST } from '../game'
import { TINT } from '../course'
import type { Run } from '../run'
import { BENCH } from './wagon'

/** Like the pegs he is a size larger than on the island. */
const SIZE = 1.2
/** He on his pile of books, reins in his paws, a cowboy hat a size too big. */
export function mouse(s: Sink, f: Frame, st: State, r: Run, shot: Shot): void {
  const c = st.ride as Car
  // Behind his books when there is something to duck for.
  const low = ducks(r)
  const seat = at(f, [BENCH[0], BENCH[1] - 0.95 * low, BENCH[2]], 0, -clamp(c.roll, -0.6, 0.6) * 0.5)
  const p = standing()
  const round = r.now === 'floats' ? r.float.round : null
  const d = sub(shot.at, atIn(seat, [0, 0.9, 0]))
  const [turn, nod] = [Math.atan2(-dot(d, seat.z), dot(d, seat.x)), Math.atan2(dot(d, seat.y), Math.hypot(dot(d, seat.x), dot(d, seat.z)))]
  const swing = 0.12 * Math.sin(r.gait * 1.1) * clamp(Math.abs(c.v) / 8)
  Object.assign(p, { yaw: 0, up: 0.5, turn: -0.5 * st.input.lean, nod: 0.05 + swing * 0.3, hands: pair(0.66, 0.12 + swing, 0.34), arms: 1, feet: pair(0.45, 0.02, 0.25),
    side: -clamp(c.roll, -0.5, 0.5) * 0.5, curl: 0.6, lift: 0.4, wag: 0.6 })
  // An ox comes over his head.
  const greg = r.oxen[0]!
  if (greg.where === 'leaps' && greg.goal === 'top') p.coil = Math.sin(clamp(greg.t / greg.long) * Math.PI)
  p.coil = Math.max(p.coil, low * 0.9)
  if (r.now === 'floats' && !round && Math.abs(r.float.a) > 0.5) Object.assign(p, { wide: 1, ears: 1, mouth: 0.3 })
  if (round && round.t < ROUND.falls) {
    const u = ease((round.t - 2) / 7)
    Object.assign(p, { turn: clamp(turn, -2.6, 2.6) * u, nod: nod * u, wide: u, mouth: 0.4 * u, ears: 1 })
  }
  // At the end of it all he looks at you as well.
  const end = r.now === 'west' ? ease((r.t - WEST.look - 60) / 14) : 0
  if (end) Object.assign(p, { turn: clamp(turn, -2.6, 2.6) * end, nod: nod * end })
  // His hat is a size too big for him, and yellow, or nobody would find him between all those oxen. And without ears that stand out
  // past it, pink on both sides, nobody would take twelve brown dots for a mouse.
  const big = { ...seat, x: mul(seat.x, SIZE), y: mul(seat.y, SIZE), z: mul(seat.z, SIZE) }
  const lid = at(him(s, st, big, p, -1, shot), [0, -0.555, 0])
  lathe(s, lid, [[0, 0.95], [0.1, 0.92]], TINT.yellow, 12)
  lathe(s, lid, [[0.1, 0.55, TINT.red], [0.26, 0.53], [0.62, 0.44]], TINT.yellow, 10)
  for (const side of sides) {
    const ear = at(lid, [-0.12, 0.34 + 0.16 * p.ears, side * 0.98], side * 0.3, side * 0.3)
    puff(s, ear, [0.12, 0.62, 0.58], TINT.brown, 11)
    puff(s, ear, [0.18, 0.4, 0.37], TINT.rose, 9)
  }
}
