import type { Rules } from '../../games/bigCheese/rules'
import { at3 } from '../track'
import { ease, eye, mix, upright } from './eyes'
import type { Directed } from './told'

// Somebody has put a diving board on the hill over the beach. He has a balloon.

/** The tick at which he is over its end, and at which he is in the water. */
const OFF = 262, IN = 490
export const dive: Directed = {
  name: 'dive',
  runs: {
    // Nothing but W: the balloon stands in his way.
    board: { at: [-88, -288.6, -15.5], long: 660, seed: 1, meets: [['wave', 345], ['splash', IN - 5]], set: (s) => void ((s.game as Rules).day!.now = 0.3), keys: () => () => ({ drive: 1 }) },
  },
  takes: [
    { run: 'board', from: 112, to: 206 },
    // To its very end.
    { run: 'board', from: 206, to: OFF + 2, eye: (_t, _k, shape) => (upright(shape) ? eye([-55.6, 9.9, -281.4], [-65.4, 13.4, -285], 0.98) : eye([-56.4, 10.4, -280.8], [-66, 12.8, -285.4], 0.8)) },
    { run: 'board', from: OFF - 4, to: OFF + 92 },
    // Down there somebody is surfing.
    { run: 'board', from: OFF + 92, to: OFF + 190, eye: (t, k, shape) => {
      const [x, y, z] = at3(k.soft, t), u = ease(t, 0, 98)
      return upright(shape) ? eye([mix(-33, -27, u), 1.6, mix(-268, -266, u)], [x, y + 2.6, z], 0.9) : eye([mix(-34, -28, u), 1.5, mix(-268, -266, u)], [x + 1.5, y + 1.8, z], 0.8)
    } },
    { run: 'board', from: IN - 32, to: IN + 62, eye: (_t, _k, shape) => (upright(shape) ? eye([-26, 1.9, -266.4], [-31.6, 2.4, -277], 0.98) : eye([-25.6, 1.7, -267.4], [-31.8, 1.6, -277], 0.88)) },
  ],
}
