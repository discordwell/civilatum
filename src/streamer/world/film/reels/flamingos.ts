import type { Rules } from '../../games/bigCheese/rules'
import type { Eye } from '../../types'
import { ease, eye, mix, upright } from './eyes'
import { along, brake, taps } from './hands'
import type { Directed } from './told'

/** The tick of his squeak: five seconds after it they all look away again, and one is late both times (places/coast/flock.ts). */
const SQUEAK = 100
/** The one that is late stands before the lens and looks at it, and the others behind it look at him. */
const late = (_t: number, _k: unknown, shape: number): Eye => (upright(shape) ? eye([-19, 2.6, -238.8], [-10.4, 3.2, -234.8], 0.84) : eye([-18.6, 2.2, -238.4], [-9, 3, -233.6], 0.8))

/** He squeaks, and 350 flamingos look at him. */
export const flamingos: Directed = {
  name: 'flamingos',
  runs: {
    beach: {
      at: [4, -232.7, 180], long: 500, meets: [['squeak', 101], ['clack', 147], ['clack', 401], ['clack', 447]],
      set(s) {
        Object.assign(s.ride, { v: 5 })
        ;(s.game as Rules).day!.now = 0.45
      },
      keys: () => {
        const go = along([[-4, -232.6], [-9, -233], [-18, -233.6]], 5)
        return (s, i) => (i < SQUEAK + 16 ? { ...go(s, i), squeak: taps(i, SQUEAK) } : i < 262 ? brake(s) : { drive: s.ride.v > -2.2 ? -0.5 : 0 })
      },
    },
  },
  takes: [
    // Small, between two lines of them that have no end.
    { run: 'beach', from: 1, to: 72, eye: (_t, _k, shape) => (upright(shape) ? eye([15, 4.6, -232], [-26, 2.6, -235], 0.72) : eye([16.5, 4.2, -231.5], [-26, 1.2, -238], 0.62)) },
    // He squeaks, and all of it happens in one picture.
    { run: 'beach', from: 72, to: 196, eye: late },
    // He, and behind him all of them.
    { run: 'beach', from: 196, to: 282, eye: (t, _k, shape) => {
      const u = ease(t, 0, 90)
      return upright(shape) ? eye([mix(-13, -12.5, u), 3.8, -234.3], [-7.6, 4.2, -233.1], 0.86) : eye([mix(-13, -12.4, u), 3.7, -234.4], [-7.6, 4.3, -232.9], 0.74)
    } },
    // Backwards, and it goes back before him.
    { run: 'beach', from: 282, to: 426, eye: (t, _k, shape) => {
      const x = mix(1.2, 4.4, ease(t, 10, 170))
      return upright(shape) ? eye([x + 1, 4, -231.8], [-16, 3, -234], 0.78) : eye([x, 3.5, -231.5], [-16, 2.8, -234.4], 0.62)
    } },
    { run: 'beach', from: 426, to: 492, eye: late },
  ],
}
