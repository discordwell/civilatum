import { DEEP } from '../../places/under/plan'
import type { Eye, V3 } from '../../types'
import { ease, eye, him, mix, upright } from './eyes'
import { taps } from './hands'
import type { Directed } from './told'

// There is no cat in this game.

/** The ticks of his squeaks: the first shows something that breathes, at the second it has heard him; and the one at which it is quite near. */
const FIRST = 24, SECOND = 190, BEFORE = 190, NEAR = 440
/** In the last run: he has the hat; the paw has him; he is over the edge; the sky. */
const HAT = 49, PAW = 272, OFF = 445, SKY = 601
const p = (x: number, y: number, z: number): V3 => [x, DEEP + y, z]
/** In the black nothing is out of the lens. */
const sharp = (at: V3, aim: V3, wide: number): Eye => eye(at, aim, wide, { soft: 0 })

export const cat: Directed = {
  name: 'cat',
  runs: {
    bed: { at: [38, 189, -90, DEEP], long: 420, meets: [['squeak', FIRST + 1], ['squeak', SECOND + 1], ['cat-wakes', SECOND + 1]], keys: () => (_s, i) => ({ squeak: taps(i, FIRST) || taps(i, SECOND) }) },
    ledge: { at: [-21.6, 231, 180, DEEP + 1.5], long: NEAR + 90, meets: [['squeak', BEFORE + 1], ['squeak', NEAR + 1]], keys: () => (_s, i) => ({ squeak: taps(i, BEFORE) || taps(i, NEAR) }) },
    last: {
      at: [-30.5, 231, 180, DEEP + 1.5], long: 640, meets: [['hat', HAT], ['paw', PAW], ['paw-off', OFF], ['sky', SKY]],
      keys: () => (s, i) => ({ drive: i < 60 ? 1 : s.ride.v > 0.4 && i < 110 ? -1 : 0 }),
    },
  },
  takes: [
    // The ring runs out, over the floor, up something, over a back, and is gone.
    { run: 'bed', from: FIRST - 10, to: FIRST + 112, eye: (t, _k, shape) => (upright(shape) ? sharp(p(41, 5.2, 178.5), p(mix(34.5, 32.6, ease(t, 10, 90)), 3, 200), 0.98) : sharp(p(38.6, 4.8, 178.4), p(mix(34.6, 33.2, ease(t, 10, 90)), 2.7, 196), 0.74)) },
    // An ear has turned.
    { run: 'bed', from: SECOND - 4, to: SECOND + 112, eye: (t, _k, shape) => {
      const u = ease(t, 0, 130)
      return upright(shape) ? sharp(p(mix(37.6, 36.6, u), mix(6, 5.6, u), mix(179.4, 182.4, u)), p(31.6, 2.6, 202), 0.86) : sharp(p(mix(35.6, 35, u), 4.4, mix(180.2, 181.8, u)), p(mix(33.8, 33.4, u), 2.9, 200), mix(0.64, 0.6, u))
    } },
    // It is somewhere else, and has never looked at him.
    { run: 'ledge', from: NEAR - 18, to: NEAR + 70, eye: (_t, _k, shape) => (upright(shape) ? sharp(p(-12.6, 5.2, 234.8), p(-22.6, 4, 226.8), 0.86) : sharp(p(-11.4, 4.8, 233.6), p(-22.4, 3.9, 227), 0.68)) },
    // The last square. He has a hat, and is proud; and then both eyes come up over the edge.
    { run: 'last', from: HAT + 70, to: OFF + 10, eye: (t, _k, shape) => {
      const u = ease(t, 0, 200), v = ease(t, 250, 380)
      return upright(shape) ? sharp(p(mix(-23.4, -24.6, u), 5.2, mix(229.4, 231.8, v)), p(-37, 4.2, mix(229.7, 231.8, v)), 0.8) : sharp(p(mix(-25.2, -26.4, u), 4.7, mix(229.9, 232, v)), p(-37, 3.9, mix(229.6, 231.3, v)), 0.7)
    } },
    // From below it looks after him, and is smaller and smaller.
    { run: 'last', from: OFF + 10, to: SKY - 24, eye: (t, k, shape) => {
      const y = him(k, t, 1)[1] - DEEP, wide = upright(shape)
      return sharp(p(wide ? -35.2 : -34.8, Math.min(-3.9, y - 5.4 * ease(t, 0, 54)), wide ? 243.6 : 243), p(mix(-34.4, -34.2, ease(t, 0, 90)), mix(y, 3.6, 0.56 - 0.26 * ease(t, 0, 100)), 236), wide ? 1.12 : 0.98)
    } },
  ],
}
