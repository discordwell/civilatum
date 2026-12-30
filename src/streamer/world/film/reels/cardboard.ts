import type { Rules } from '../../games/bigCheese/rules'
import { ease, eye, head, him, mix, upright } from './eyes'
import type { Directed } from './told'

/** How high the lid of the carton is where he comes down. */
const LID = 19.8
/** Off something high, with four hats on, into cardboard. */
export const cardboard: Directed = {
  name: 'cardboard',
  runs: {
    off: {
      at: [-6, 72.2, 183, 40], hats: ['cowboy', 'party', 'duck', 'top'], long: 500, meets: [['fall', 148], ['through', 224], ['gull', 258]],
      set(s) {
        // He has held on by his paws only just now: this time he does not (ride/hang.ts).
        s.hung = 0
        Object.assign(s.ride, { v: 5 })
        ;(s.game as Rules).day!.now = 0.45
      },
      keys: () => (s) => ({ drive: s.fall ? 0 : 1, jump: s.ride.at[0] > -16 && s.ride.at[0] < -11.5 }),
    },
  },
  takes: [
    // High up, and glad of it.
    { run: 'off', from: 40, to: 94, eye: (t, k, shape) => {
      const h = him(k, t), u = ease(t, 0, 54)
      return upright(shape) ? eye([-1.8, 37.8, 76.4], [mix(-15, -18, u), mix(32, 31.6, u), mix(73.4, 74.4, u)], 0.86) : eye([0, 38.4, 77], [mix(-18, -21, u), h[1] - 0.6, 72.8], 0.78)
    } },
    // What lies below.
    { run: 'off', from: 94, to: 150, eye: (t, _k, shape) => (upright(shape) ? eye([-19, 38.5, 91], [mix(-22, -28, ease(t, 0, 50)), 28, 77], 1) : eye([-19.5, 38.5, 91], [mix(-24, -28, ease(t, 0, 50)), 28.6, 77], 0.94)) },
    // He knows.
    { run: 'off', from: 150, to: 177, eye: (t, k, shape) => {
      const h = head(k, t)
      return eye([h[0] - 4.2, h[1] + 0.4, h[2] + 2.2], [h[0], h[1] + 0.9, h[2]], upright(shape) ? 0.96 : 0.9)
    } },
    // After him, and there he was.
    { run: 'off', from: 177, to: 250, eye: (t, k, shape) => {
      const h = him(k, t), y = Math.max(h[1] + 4.6, LID + 7)
      return eye([h[0] + 0.6, y, h[2] + 0.5], [h[0] - 0.7, LID, h[2]], upright(shape) ? 1 : 0.95, { up: [-1, 0, 0.2] })
    } },
    // Who has seen it?
    { run: 'off', from: 250, to: 282, eye: (_t, _k, shape) => (upright(shape) ? eye([-29.6, 21.8, 80.2], [-35.4, 20.7, 79.7], 0.86) : eye([-30.4, 21.5, 80], [-35.4, 20.5, 79.6], 0.75)) },
    // And when he has gone, too.
    { run: 'off', from: 282, to: 436, eye: (_t, _k, shape) => (upright(shape) ? eye([-32.4, 22.6, 89.4], [-38.4, 21.4, 79.4], 0.9) : eye([-33, 22, 87.5], [-38.2, 21.3, 79], 0.8)) },
  ],
}
