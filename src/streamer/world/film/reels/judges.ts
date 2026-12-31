import { along } from '../../../roll/arcs'
import { spotAt } from '../../../roll/model'
import type { Rules } from '../../games/bigCheese/rules'
import { HOURS } from '../../isle/story/hour'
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

/** Before the first of the blue ramps, and at the hour at which one gets there from below: else it would be night for a moment while he falls. */
const set = (s: State): void => {
  ;(s.game as Rules).day!.now = HOURS.sunrise
  climbFrom(s, 3)
}

export const judges: Directed = {
  name: 'judges',
  runs: { climb: { at: 'heap.foot', long: 960, seed: 893, meets: [['climb', LEAPS], ['climb', SHORT]], set, keys: () => leaps } },
  takes: [
    // Up the ramp, arms high; they have seen enough; and he bows to them and rolls on.
    { run: 'climb', from: 112, to: LANDS + 74, eye: (t, k, shape) => {
      const u = ease(t, 30, 140), aim = mix3(near(k, t), [9.8, 58.6, -5.4], upright(shape) ? mix(0.06, 0.34, ease(t, 60, 104)) : mix(0.06, 0.36, ease(t, 60, 104)))
      return upright(shape) ? inside([mix(24.4, 22.6, u), 59, mix(-3.6, -11, u)], aim, mix(0.78, 0.72, u)) : inside([mix(24.4, 22.6, u), 59, mix(-3.6, -11, u)], aim, mix(0.66, 0.58, u))
    } },
    // The second one. By a hand; down past a storey; and up again.
    { run: 'climb', from: SHORT - 46, to: UP - 38, eye: (t, k, shape) => {
      const aim = mix3([-3.4, 55.6, -11.4], near(k, t, 7), 0.68)
      return upright(shape) ? inside([-10.6, 55.4, -22.6], aim, 1) : inside([-10.8, 55.2, -22.2], aim, 0.8)
    } },
    // They think it over, and are of one mind.
    { run: 'climb', from: UP - 38, to: UP + 34, eye: (_t, _k, shape) => (upright(shape) ? inside([-14.6, 60.6, -11.4], [-9.2, 60.5, -3.4], 0.68) : inside([-14.6, 60.6, -11.4], [-9.2, 60.5, -3.4], 0.52)) },
    // He looks at it; and at you.
    { run: 'climb', from: UP + 34, to: UP + 150, eye: (_t, _k, shape) => (upright(shape) ? inside([1.6, 59.2, -20.8], [2.7, 59, -12.3], 0.66) : inside([1.8, 59.2, -20.4], [2.4, 59, -12.3], 0.54)) },
  ],
}
