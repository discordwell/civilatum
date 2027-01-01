import type { Eye, State } from '../../../types'
import { along, brake } from '../hands'
import { ease, eye, mix, upright } from '../eyes'
import type { Directed } from '../told'

/** He waits until the frog has come; then he goes, over the root and onto the bench at the abyss. */
const GOES = 200, BENCH = [-30, 217.4] as const
const WAY = [[57, 123], [40, 135], [22, 147], [10, 158], [6, 170], [2.5, 182], [0.8, 189.5], [-0.2, 196], [-1.1, 200.2], [-2.7, 204.5], [-5.3, 208.6], [-8.9, 212.2], [-13.4, 215.1], [-18.5, 216.7], [-24, 217.4], [-36, 217.4]] as const
const hand = (): ((s: State, i: number) => ReturnType<typeof brake>) => {
  const on = along(WAY, 7.5), slow = along(WAY, 4)
  let stands = false
  return (s, i) => {
    const z = s.ride.at[2], a = on(s, i), b = slow(s, i)
    return i < GOES ? {} : (stands ||= z > 210 && s.ride.at[0] < BENCH[0] + 2.2) ? brake(s) : z > 180 ? b : a
  }
}
/** Six hats of the alp, one on the other; and a toadstool on top is a good place for a frog. */
export const frog: Directed = {
  name: 'frog',
  runs: {
    six: {
      at: [57, 123, -30], hats: ['acorn', 'walnut', 'egg', 'thimble', 'strawberry', 'agaric'], play: 'alp', long: 2300, seed: 1, meets: [['lift-on', 159], ['frog-hops', 1960], ['frog-lands', 1996]],
      set: (s) => void (s.cast['hut.way-down'] = { was: -9, course: 0, out: 0, wave: 0 }),
      keys: hand,
    },
  },
  takes: [
    // He has six of them on already, and somebody wants to come along.
    { run: 'six', from: 62, to: 236, eye(t, _k, shape): Eye {
      const u = ease(t, 0, 174), tall = upright(shape)
      return eye([mix(68, 67, u), 22.2, mix(135, 134, u)], [mix(59.5, 58, u), mix(24.2, 25.2, u), 124], tall ? 0.86 : 0.78)
    } },
    // The bench at the abyss. Nothing happens; then he leaps, for no reason; then nothing happens.
    { run: 'six', from: 1856, to: 2140, eye(t, _k, shape): Eye {
      const u = ease(t, 0, 284), tall = upright(shape)
      return eye([mix(-37, -36.4, u), 23.6, mix(204, 205, u)], [-29.2, 25, 216.7], tall ? 0.78 : 0.74)
    } },
  ],
}
