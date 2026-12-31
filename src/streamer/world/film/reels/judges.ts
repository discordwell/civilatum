import type { Eye, Input, State, V3 } from '../../types'
import { climbFrom, climbOf } from '../../places/heap/gate'
import { ease, eye, mix, upright } from './eyes'
import type { Directed } from './told'

// Three ducks sit above the blue ramps in the wastebasket and hold up marks. The first leap they like.

/** Where the first ramp ends, and the second (roll/course.ts). Between them he lets the key come up so far before the edge, and has held it from so far on. */
const LIPS = [125.76, 150.9] as const, LETS = [1.3, 2.5] as const, FROM = [3.6, 6.5] as const
/** Ticks: their marks; he is down on the far side; he falls short; the wagon has him; and he is up again. */
const MARKS = 184, LANDS = 221, SHORT = 525, BOING = 575, UP = 682
function leaps(s: State, i: number): Input {
  const c = climbOf(s)
  if (!c || c.fall || c.falls.length) return {}
  const n = c.x < 126 ? 0 : 1, near = LIPS[n] - c.x
  return { drive: i > 20 ? 1 : 0, lean: Math.abs(c.lean) > 0.12 ? -Math.sign(c.lean) : 0, jump: !c.air && near < FROM[n] && near > LETS[n] }
}
/** In there no wire stands before him, and what is behind him is soft. */
const inside = (at: V3, aim: V3, wide: number): Eye => eye(at, aim, wide, { open: 1, soft: 1.2 })

export const judges: Directed = {
  name: 'judges',
  runs: { climb: { at: 'heap.foot', long: 960, seed: 893, meets: [], set: (s) => climbFrom(s, 3), keys: () => leaps } },
  takes: [
    // Up he comes, arms high, and over their heads.
    { run: 'climb', from: 136, to: LANDS + 78, eye: (t, _k, shape) => {
      const u = ease(t, 50, 130)
      return upright(shape) ? inside([12.4, 59.4, -18.4], [10.8, mix(60, 58.6, u), mix(-4, -6, u)], 0.98) : inside([13.4, 59.2, -17.4], [10.6, mix(60.4, 58.8, u), mix(-3, -6, u)], 0.88)
    } },
    // The second one.
    { run: 'climb', from: SHORT - 58, to: UP - 14, eye: (_t, _k, shape) => (upright(shape) ? inside([-10.2, 58.4, -23], [-3.6, 56.6, -9], 1.2) : inside([-10.6, 58, -22.8], [-3.4, 56.8, -8], 1.05)) },
    // They are of one mind.
    { run: 'climb', from: UP - 14, to: UP + 34, eye: (_t, _k, shape) => (upright(shape) ? inside([-14.6, 60.6, -11.4], [-9.2, 60.4, -3.4], 0.7) : inside([-14.6, 60.6, -11.4], [-9.2, 60.4, -3.4], 0.55)) },
    { run: 'climb', from: UP + 34, to: UP + 160, eye: (_t, _k, shape) => (upright(shape) ? inside([-0.6, 59, -20], [3, 59.4, -12.3], 0.7) : inside([-0.6, 59, -19.6], [2.4, 59.4, -12.3], 0.6)) },
  ],
}
void MARKS, void BOING
