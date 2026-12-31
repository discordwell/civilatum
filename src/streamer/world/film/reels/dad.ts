import { atIn, turned } from '../../../deadwatch/ending/mesh'
import type { Rules } from '../../games/bigCheese/rules'
import { hand } from '../../isle/lines/hands'
import { family, type FamilyMe } from '../../places/exit/family'
import { exitGoal } from '../../places/exit/line.hands'
import { board } from '../../places/exit/line'
import { wrap } from '../../ride/tuning'
import type { Eye, Frame, V3 } from '../../types'
import { at3, STANDS, type Track } from '../track'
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
        // Their prize, a suitcase with glasses on, is gone already: beside what is said of glasses it was a joke of its own.
        s.cast['hat-dad'] = { yaw: 0, took: -1e6, at: null, caught: 0 }
        s.cast.family = { ...family.begin(() => 0.5), along: 5, v: 3 }
      },
      keys: () => { const go = hand('good', 1, exitGoal); return (s, i) => (i < TREE - 60 ? go(s) : {}) },
    },
  },
  takes: [
    // From the filling station's roof: over its edge, and down onto theirs.
    { run: 'roof', from: 486, to: LANDS + 5, eye: (t, k, shape) => {
      const f = wagon(k, 0), aim = mix3(at3(k.head, t), atIn(f, [-0.6, 7.4, 0]), 0.55)
      return upright(shape) ? eye(atIn(f, [8.6, 9.3, 7.6]), aim, 0.92, { talk: 40 }) : eye(atIn(f, [7.4, 9.1, 6.6]), aim, 0.8, { talk: 40 })
    } },
    // Something has come down on it. It is not the first time.
    { run: 'roof', from: LANDS + 5, to: LANDS + 90, eye: (t, k, shape) => (upright(shape) ? beside(k, t, [7.4, 3.7, 3], [-0.7, 3.4, 1.1], 0.66, { talk: 40 }) : beside(k, t, [6.9, 3.6, 3], [-0.7, 3.5, 1.2], 0.54, { talk: 40 })) },
    // They drive, and he with them. A suitcase goes, and somebody has seen it. (Before them, on the road: beside it run the telephone wires.)
    { run: 'roof', from: LANDS + 90, to: ANSWER + 134, eye: (t, k, shape) => {
      const u = ease(t, 0, 270)
      return upright(shape) ? beside(k, t, [mix(9.4, 8.6, u), 5.8, 5], [-0.7, 6, 0.4], 1.12, { talk: 40 }) : beside(k, t, [mix(8.4, 7.6, u), 5.5, mix(5, 4.9, u)], [-0.8, 6, 0.4], 1.02, { talk: 40 })
    } },
    { run: 'roof', from: TREE - 92, to: TREE - 4, eye: (_t, _k, shape) => (upright(shape) ? eye([-233.2, 20.1, -138.2], [-236.3, 19.8, -139.85], 0.72, { talk: 0 }) : eye([-233.4, 20.1, -138.6], [-236.2, 19.8, -139.75], 0.6, { talk: 0 })) },
    // Beside him: who comes, and does not see him, and who does.
    { run: 'roof', from: TREE - 4, to: TREE + 146, eye: (_t, _k, shape) => (upright(shape) ? eye([-238.2, 21.3, -134.6], [-233.3, 20.8, -141.6], 0.78, { talk: 0 }) : eye([-236.9, 20.9, -135], [-233.3, 20.7, -141.4], 0.62, { talk: 0 })) },
  ],
}
