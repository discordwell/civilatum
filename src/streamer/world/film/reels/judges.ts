import { along } from '../../../roll/arcs'
import { spotAt } from '../../../roll/model'
import { climbFrom, climbOf } from '../../places/heap/gate'
import { CLIMB } from '../../places/heap/shape'
import type { Eye, Input, State, V3 } from '../../types'
import { STANDS, type Track } from '../track'
import { ease, eye, him, mix, mix3, upright } from './eyes'
import type { Directed } from './told'

// Three ducks sit above the blue ramps in the wastebasket and hold up marks. The first leap they like.

/** Where the first ramp ends, and the second (roll/course.ts). Between them he lets the key come up so far before the edge, and has held it from so far on. */
const LIPS = [125.76, 150.9] as const, LETS = [1.3, 2.5] as const, FROM = [3.6, 6.5] as const
/** Ticks: he leaps, and is down on the far side; he falls short; and he is up again. */
const LEAPS = 124, LANDS = 221, SHORT = 522, UP = 679
/** What they have said by then. It comes of the climb's own dice, and no moment tells of it: another throw before it, and the joke is gone. */
const SAID = [[LANDS, '9 8 10'], [UP, '2 2 2']] as const
function leaps(s: State, i: number): Input {
  const c = climbOf(s), said = SAID.find(([tick]) => tick === i)?.[1], marks = c?.jury?.marks.join(' ')
  if (said && marks !== said) throw new Error(`the ducks say ${marks} at tick ${i}, and not ${said}: look for another seed.`)
  if (!c || c.fall || c.falls.length) return {}
  const n = c.x < 126 ? 0 : 1, near = LIPS[n] - c.x
  return { drive: i > 20 ? 1 : 0, lean: Math.abs(c.lean) > 0.12 ? -Math.sign(c.lean) : 0, jump: !c.air && near < FROM[n] && near > LETS[n] }
}
/** In there no wire stands before him, and what is behind him is soft. */
const inside = (at: V3, aim: V3, wide: number): Eye => eye(at, aim, wide, { open: 1, soft: 1.2 })

/** Where he is: in a fall in there the island knows only where it began. */
function he(k: Track, t: number): V3 {
  const i = Math.max(0, Math.min(k.stands.length - 1, Math.floor(t / STANDS))), fall = climbOf(k.stands[i]!)?.fall
  if (!fall) return him(k, t)
  const { turn, out, up } = along(fall.mouse, fall.time + (t - i * STANDS) / 60), [x, y, z] = spotAt([turn, out, up])
  return [x, y + CLIMB + 0.8, z]
}
/** The same, evened out: a camera is slower than somebody who falls. */
const near = (k: Track, t: number, wide = 9): V3 => {
  const all = [-2, -1, 0, 1, 2].map((d) => he(k, Math.max(0, t + d * wide)))
  return [0, 1, 2].map((a) => all.reduce((sum, p) => sum + p[a]!, 0) / 5) as unknown as V3
}

export const judges: Directed = {
  name: 'judges',
  runs: { climb: { at: 'heap.foot', long: 960, seed: 893, meets: [['climb', LEAPS], ['climb', SHORT]], set: (s) => climbFrom(s, 3), keys: () => leaps } },
  takes: [
    // Up he comes, arms high; they have seen enough; and he bows to them and rolls on.
    { run: 'climb', from: 138, to: LANDS + 84, eye: (t, k, shape) => {
      const u = ease(t, 20, 120), aim = mix3(near(k, t), [9.4, 58.8, -6], upright(shape) ? mix(0.3, 0.46, ease(t, 0, 46)) : mix(0.3, 0.44, ease(t, 0, 46)))
      return upright(shape) ? inside([13.2, mix(58.4, 59, u), -17], aim, mix(0.88, 0.98, u)) : inside([mix(14.6, 14, u), mix(58, 58.8, u), -15.6], aim, mix(0.66, 0.84, u))
    } },
    // The second one. By a hand; down past a storey; and up again.
    { run: 'climb', from: SHORT - 46, to: UP - 12, eye: (t, k, shape) => {
      const aim = mix3([-4.6, 55.6, -10.6], near(k, t, 7), 0.5)
      return upright(shape) ? inside([-10.6, 55.4, -22.6], aim, 1.06) : inside([-10.8, 55.2, -22.2], aim, 0.9)
    } },
    // They are of one mind.
    { run: 'climb', from: UP - 12, to: UP + 36, eye: (_t, _k, shape) => (upright(shape) ? inside([-14.6, 60.6, -11.4], [-9.2, 60.5, -3.4], 0.68) : inside([-14.6, 60.6, -11.4], [-9.2, 60.5, -3.4], 0.52)) },
    // He looks at it; and at you.
    { run: 'climb', from: UP + 36, to: UP + 158, eye: (_t, _k, shape) => (upright(shape) ? inside([-0.6, 59.1, -20.4], [3, 59.1, -12.3], 0.7) : inside([-0.6, 59.1, -19.8], [2.4, 59.1, -12.3], 0.62)) },
  ],
}
