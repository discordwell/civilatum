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
    { run: 'roof', from: 462, to: 648, eye: (t, k, shape) => beside(k, t, upright(shape) ? [6.6, 3.4, 9.4] : [5.4, 2.9, 7.6], [-0.7, mix(6.6, 6, ease(t, 60, 110)), 0], upright(shape) ? 1.15 : 1.02, { talk: 40 }) },
    { run: 'roof', from: 648, to: ANSWER + 138, eye: (t, k, shape) => {
      const u = ease(t, 0, 260)
      return beside(k, t, upright(shape) ? [mix(4.6, 1.6, u), 5.6, 10.5] : [mix(5.2, 1.2, u), 5.4, 8.6], [-0.9, 6.3, 0], upright(shape) ? 1.1 : 0.98, { talk: 40 })
    } },
    { run: 'roof', from: TREE - 80, to: TREE - 6, eye: (_t, _k, shape) => (upright(shape) ? eye([-233.2, 20.1, -138.2], [-236.3, 19.75, -139.9], 0.72, { talk: 0 }) : eye([-233.4, 20.1, -138.6], [-236.2, 19.75, -139.8], 0.62, { talk: 0 })) },
    { run: 'roof', from: TREE - 6, to: TREE + 170, eye: (_t, _k, shape) => (upright(shape) ? eye([-231.6, 22.6, -132.6], [-233.2, 20.8, -141.4], 0.8, { talk: 0 }) : eye([-231.4, 22.2, -133.6], [-233.2, 20.9, -141.4], 0.74, { talk: 0 })) },
  ],
}
