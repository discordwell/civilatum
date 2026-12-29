import { atIn, dot, sub, type Frame, type Sink } from '../../../../deadwatch/ending/mesh'
import { clamp, ease } from '../../../../roll/math'
import { pair, standing } from '../../../../roll/pose'
import { at } from '../../../../roll/props/kit'
import { mouse as him } from '../../../hero/mouse'
import type { Car, Shot, State } from '../../../types'
import { ROUND } from '../float'
import type { Run } from '../run'
import { BENCH } from './wagon'

/** He on his pile of books, reins in his paws, a cowboy hat a size too big. */
export function mouse(s: Sink, f: Frame, st: State, r: Run, shot: Shot): void {
  const c = st.ride as Car
  const seat = at(f, BENCH, 0, -clamp(c.roll, -0.6, 0.6) * 0.5)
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
  if (r.now === 'floats') p.coil = Math.max(p.coil, r.float.crouch * 0.8)
  if (r.now === 'floats' && !round && Math.abs(r.float.a) > 0.5) Object.assign(p, { wide: 1, ears: 1, mouth: 0.3 })
  if (round && round.t < ROUND.falls) {
    const u = ease((round.t - 2) / 7)
    Object.assign(p, { turn: clamp(turn, -2.6, 2.6) * u, nod: nod * u, wide: u, mouth: 0.4 * u, ears: 1 })
  }
  // At the very beginning, and at the end of it all, he looks at you as well.
  if (r.now === 'west' && r.t > 340) Object.assign(p, { turn: clamp(turn, -2.6, 2.6) * ease((r.t - 340) / 14), nod: nod * ease((r.t - 340) / 14) })
  him(s, st, seat, p, -1)
}
