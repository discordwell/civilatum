import type { Rules } from '../../games/bigCheese/rules'
import type { Eye, V3 } from '../../types'
import { ease, eye, goes, mix, through, upright, type Key } from './eyes'
import type { Directed } from './told'

/** The ticks at which it has him, and at which he is on his own wheel again. */
const ON = 86, OFF = 721
/** The film leaves him on his way up, and is there again before the top: the notes are where they were. */
const OUT = 300, IN = 404

/** From the south, for there the mountain stands behind him, and what he leaves falls into the meadow. */
const OVER: readonly Key[] = [
  { t: IN, round: -72, far: 12.6, up: 3.4, wide: 0.86, over: 1.4 }, { t: IN + 80, round: -88, far: 13.6, up: 4, wide: 0.88, over: 1.2 }, { t: 560, round: -104, far: 14, up: 4.2, wide: 0.9, ahead: -1, over: 1 },
  { t: 620, round: -60, far: 12.4, up: 1.6, wide: 0.92, ahead: -1.4, over: 1.6 }, { t: 672, round: -26, far: 12, up: -1.4, wide: 0.95, ahead: -2, over: 2.6 }, { t: OFF + 14, round: -12, far: 11, up: 0.2, wide: 0.95, ahead: -1.6, over: 2 },
]

/** The note says that it is no longer solid. */
export const rainbow: Directed = {
  name: 'rainbow',
  runs: {
    over: {
      at: 'ring.rainbow', long: 780, seed: 1, meets: [['rail', ON], ['off', OFF]],
      set(s) {
        ;(s.game as Rules).day!.now = 0.4
      },
      keys: () => () => ({ drive: 1 }),
    },
  },
  takes: [
    // The note, so near that one reads it; and he gets on all the same.
    { run: 'over', from: 46, to: 190, eye: (t, _k, shape): Eye => {
      const u = ease(t, 20, 132), on: V3 = [-15.4, 7.4, 134.6]
      return upright(shape) ? eye([mix(-7.4, -8, u), 7.6, mix(145.6, 146.4, u)], [mix(-15.4, -17, u), mix(7.6, 9.6, u), 134.6], 0.95, { on }) : eye([mix(-6.6, -7.4, u), 7.2, mix(144.2, 145.2, u)], [mix(-15.8, -18, u), mix(7.4, 9.2, u), 134.8], 0.8, { on })
    } },
    // Up it goes, and one sees how high.
    { run: 'over', from: 190, to: OUT, eye: (t, _k, shape): Eye => {
      const u = ease(t, 0, OUT - 190)
      return upright(shape) ? eye([mix(-15, -17, u), mix(7.4, 8.4, u), 150.5], [mix(-23.5, -28, u), mix(12.4, 19.4, u), 137.6], 0.98) : eye([mix(-14.4, -16.4, u), mix(7.2, 8.2, u), 151], [mix(-24, -29, u), mix(12, 18.6, u), 137.6], 0.9)
    } },
    // Over the top, a note a stripe, and down again while it falls to pieces behind him.
    { run: 'over', from: IN, to: OFF + 34, eye(t, k, shape, w) {
      const key = through(OVER, IN + t)
      return goes(w, k, t, upright(shape) ? { ...key, far: key.far * 1.06, wide: key.wide * 1.12 } : key)
    } },
  ],
}
