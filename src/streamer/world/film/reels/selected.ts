import type { Rules } from '../../games/bigCheese/rules'
import { cursorOf } from '../../isle/cursor'
import { deleteAt, start } from '../../isle/cursor/plays'
import type { Eye, V3 } from '../../types'
import { eye, him, upright } from './eyes'
import { along, brake, taps } from './hands'
import type { Directed } from './told'

// He was riding his cheese, and somebody has selected him. The seed says whom he meets in the sky (isle/meets): the arrow, which marks him once more.

/** The middle of the piece, on the grass. */
const MIDST: V3 = [-29, 7, 113]
/** The ticks at which the arrow comes, at which the piece is gone (isle/cursor/plays.ts), and at which they are in the sky. */
const COMES = 200, GONE = COMES + 147, SKY = 449
/** The tick at which they come down. Seconds after which it puts the piece back: they lie beside it by then. */
const DOWN = 781, BACK = 8.6
const beside = (_t: number, _k: unknown, shape: number): Eye => (upright(shape) ? eye([-23.4, 12.4, 134.6], [-33.2, 8.3, 121.6], 1) : eye([-23.6, 12.2, 133.6], [-32.2, 7.9, 121.4], 0.74))
export const selected: Directed = {
  name: 'selected',
  runs: {
    meadow: {
      at: [-26.4, 101.4, -90], hats: ['cowboy'], long: 1000, seed: 5, meets: [['erased', GONE], ['nothing', 369], ['sky', SKY]],
      set(s) {
        ;(s.game as Rules).day!.now = 0
        // It has seen them, and is on its way: from here on it does by itself what it always does.
        const me = cursorOf(s)!
        start(me, s, deleteAt(MIDST, 0, [4.7, 4.3], BACK))
        me.play!.since = COMES
      },
      keys: () => {
        const go = along([[-26.4, 106], [-26.6, 111.5], [-26.8, 118]], 3.4)
        return (s, i) => ({ ...(i < 40 ? {} : s.ride.at[2] < 110.6 ? go(s, i) : brake(s)), squeak: taps(i, 10) })
      },
    },
  },
  takes: [
    // Nothing in the world is wrong. And one picture for all that comes of it.
    { run: 'meadow', from: COMES + 4, to: GONE + 52, eye: (_t, _k, shape) => (upright(shape) ? eye([-26.6, 10.4, 128.6], [-28.2, 10.2, 113], 0.96) : eye([-25.6, 9.7, 124.6], [-28.6, 8.7, 113], 0.74)) },
    // Down through the chequers.
    { run: 'meadow', from: GONE + 52, to: SKY - 6, eye: (t, k, shape) => {
      const h = him(k, t)
      return eye([-28.6, h[1] + 8.5, 115.4], [-29, h[1] - 2, 113.1], upright(shape) ? 1.04 : 0.95)
    } },
    // Out of the sky; and it has not lost sight of him.
    { run: 'meadow', from: SKY - 6, to: SKY + 80 },
    { run: 'meadow', from: DOWN - 52, to: DOWN - 4 },
    { run: 'meadow', from: DOWN - 4, to: DOWN + 56, eye: beside },
    // It puts everything back, and nothing in the world is wrong.
    { run: 'meadow', from: DOWN + 98, to: DOWN + 194, eye: beside },
  ],
}
