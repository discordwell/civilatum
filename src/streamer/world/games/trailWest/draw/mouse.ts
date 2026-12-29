import { atIn, dot, sub, type Frame, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { create as climb } from '../../../../roll/engine'
import { clamp, ease } from '../../../../roll/math'
import { figure, headOf } from '../../../../roll/mouse'
import { pair, standing } from '../../../../roll/pose'
import { at, lathe } from '../../../../roll/props/kit'
import type { Car, State } from '../../../types'
import { ROUND } from '../float'
import { EGA } from '../map'
import type { Run } from '../run'
import { BENCH } from './wagon'

// Stands in until job `hero` has him on the box: the mouse of the climb on his books, reins in his paws, a cowboy hat.

const still = climb()

export function mouse(s: Sink, f: Frame, st: State, r: Run, eye: V3): void {
  still.tick = st.tick
  const c = st.ride as Car
  const seat = at(f, BENCH, 0, -clamp(c.roll, -0.6, 0.6) * 0.5)
  const p = standing()
  const round = r.now === 'floats' ? r.float.round : null
  const d = sub(eye, atIn(seat, [0, 1.2, 0]))
  const [turn, nod] = [Math.atan2(-dot(d, seat.z), dot(d, seat.x)), Math.atan2(dot(d, seat.y), Math.hypot(dot(d, seat.x), dot(d, seat.z)))]
  Object.assign(p, { yaw: 0, up: 0.5, turn: -0.5 * st.input.lean, nod: 0.05, hands: pair(0.62, 0.1, 0.3), feet: pair(0.45, 0.02, 0.25), side: -clamp(c.roll, -0.5, 0.5) * 0.5, curl: 0.6, lift: 0.4 })
  // An ox comes over his head.
  const greg = r.oxen[0]!
  if (greg.where === 'leaps' && greg.goal === 'top') p.coil = Math.sin(clamp(greg.t / greg.long) * Math.PI)
  if (r.now === 'floats') p.coil = Math.max(p.coil, r.float.crouch * 0.8)
  if (round && round.t < ROUND.falls) {
    const u = ease((round.t - 2) / 7)
    Object.assign(p, { turn: clamp(turn, -2.4, 2.4) * u, nod: nod * u, wide: u, mouth: 0.4 * u, ears: 1 })
  }
  figure(s, seat, p, still)
  const hat = at(headOf(seat, p), [0, 0.42, 0])
  lathe(s, hat, [[0, 1.08], [0.12, 1.02]], EGA.brown, 12)
  lathe(s, hat, [[0.1, 0.72], [0.7, 0.55]], EGA.brown, 10)
  lathe(s, hat, [[0.1, 0.74], [0.28, 0.71]], EGA.black, 10)
}
