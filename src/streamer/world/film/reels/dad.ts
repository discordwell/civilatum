import { atIn, turned } from '../../../deadwatch/ending/mesh'
import type { Rules } from '../../games/bigCheese/rules'
import { hand } from '../../isle/lines/hands'
import { family, type FamilyMe } from '../../places/exit/family'
import { exitGoal } from '../../places/exit/line.hands'
import { board } from '../../places/exit/line'
import { wrap } from '../../ride/tuning'
import type { Eye, Frame, V3 } from '../../types'
import { STANDS, type Track } from '../track'
import { ease, eye, mix, mix3, upright } from './eyes'
import type { Directed } from './told'

// He lands on the roof of somebody's family vacation.

/** The ticks at which he comes down on it; at which a suitcase goes off at the back, and what is said of that; at which they stand beside the tree; and from there on he does nothing any more. */
const LANDS = 561, LOST = 681, ANSWER = 810, TREE = 1262
const start = atIn(board, [1, 0, 0])

/** Their wagon, evened out: whoever films them drives beside them. */
function wagon(k: Track, t: number): Frame {
  const u = Math.max(0, Math.min(k.stands.length - 1, t / STANDS)), i = Math.min(k.stands.length - 2, Math.floor(u)), q = u - i
  const [a, b] = [k.stands[i]!.cast.family as FamilyMe, k.stands[i + 1]!.cast.family as FamilyMe]
  return turned(mix3(a.at, b.at, q), a.yaw + wrap(b.yaw - a.yaw) * q)
}
const beside = (k: Track, t: number, at: V3, aim: V3, wide: number, more?: Partial<Eye>): Eye => { const f = wagon(k, t); return eye(atIn(f, at), atIn(f, aim), wide, more) }

export const dad: Directed = {
  name: 'dad',
  runs: {
    roof: {
      at: [start[0], start[2], (Math.atan2(-board.x[2], board.x[0]) * 180) / Math.PI, start[1]], long: 1500, seed: 1,
      meets: [['line', LANDS], ['say', LANDS + 1], ['say', LOST], ['say', ANSWER]],
      set(s) {
        ;(s.game as Rules).day!.now = 0.42
        Object.assign(s.ride, { v: 7 })
        // They stand beside the filling station already.
        s.cast.family = { ...family.begin(() => 0.5), along: 5, v: 3 }
      },
      keys: () => { const go = hand('good', 1, exitGoal); return (s, i) => (i < TREE - 60 ? go(s) : {}) },
    },
  },
  takes: [
    // From before them: out of the evening he comes, over the edge of the roof, onto theirs.
    { run: 'roof', from: 488, to: LOST - 9, eye: (t, k, shape) => {
      // A little higher than the filling station's roof, past the end of it: so one sees him come over its edge, and who sits below. When they drive it comes round to their side.
      const u = ease(t, 96, 190), v = ease(t, 0, 80)
      return upright(shape) ? beside(k, t, [mix(12.8, 10.6, u), mix(8.2, 6.4, u), mix(4, 7.4, u)], [-0.6, mix(7, 6.2, v), 0.6], 0.96, { talk: 40 }) : beside(k, t, [mix(12.4, 9.4, u), mix(8.1, 5.8, u), mix(4, 7, u)], [-0.6, mix(6.8, 6, v), 0.6], 0.84, { talk: 40 })
    } },
    // A suitcase goes, and somebody has seen it.
    { run: 'roof', from: LOST - 9, to: ANSWER + 134, eye: (t, k, shape) => {
      const u = ease(t, 0, 230)
      return upright(shape) ? beside(k, t, [mix(7.4, 2.4, u), 5.6, mix(8.8, 8.6, u)], [-0.9, 6.5, 0], 1.18, { talk: 40 }) : beside(k, t, [mix(6.8, 1.6, u), 5.4, mix(7.2, 7, u)], [-0.8, 6.7, 0], 1.08, { talk: 40 })
    } },
    { run: 'roof', from: TREE - 92, to: TREE - 4, eye: (_t, _k, shape) => (upright(shape) ? eye([-233.2, 20.1, -138.2], [-236.3, 19.8, -139.85], 0.72, { talk: 0 }) : eye([-233.4, 20.1, -138.6], [-236.2, 19.8, -139.75], 0.6, { talk: 0 })) },
    { run: 'roof', from: TREE - 4, to: TREE + 164, eye: (_t, _k, shape) => (upright(shape) ? eye([-238.2, 21.4, -132.8], [-234.3, 20.9, -141.4], 0.88, { talk: 0 }) : eye([-235.2, 20.8, -133.7], [-233.8, 20.7, -141.8], 0.7, { talk: 0 })) },
  ],
}
