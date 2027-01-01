import type { Eye, State } from '../../../types'
import { along, brake } from '../hands'
import { ease, eye, mix, upright } from '../eyes'
import type { Directed } from '../told'
import { stays } from './hour'

/** He waits until the frog has come; then he goes, over the root and onto the bench at the abyss. */
const GOES = 290, BENCH = [-30, 217.4] as const
const WAY = [[70.5, 115], [61, 117], [50, 126], [38, 136], [22, 147], [10, 158], [6, 170], [2.5, 182], [0.8, 189.5], [-0.2, 196], [-1.1, 200.2], [-2.7, 204.5], [-5.3, 208.6], [-8.9, 212.2], [-13.4, 215.1], [-18.5, 216.7], [-24, 217.4], [-36, 217.4]] as const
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
      at: [70.5, 115, -118], hats: ['acorn', 'walnut', 'egg', 'thimble', 'strawberry', 'agaric'], play: 'alp', set: stays(0), long: 2360, seed: 1, meets: [['lift-on', 146], ['frog-hops', 2205], ['frog-lands', 2241]],
      keys: hand,
    },
  },
  takes: [
    // He has six of them on already, and somebody wants to come along. (On the trodden round, he and the eye: three steps beside it he stood in daisies up to his chest, and nobody could count the hats.)
    { run: 'six', from: 46, to: 222, eye(t, _k, shape): Eye {
      const u = ease(t, 0, 176), tall = upright(shape)
      return eye([mix(64.9, 65.3, u), 22.9, mix(124.9, 124.3, u)], [mix(70.9, 70.5, u), 24.7, 115], tall ? 1 : 0.9)
    } },
    // The bench at the abyss. Nothing happens; then he leaps, for no reason; then nothing happens.
    { run: 'six', from: 2101, to: 2351, eye(t, _k, shape): Eye {
      const u = ease(t, 0, 250), tall = upright(shape)
      return eye([mix(-35.6, -35, u), 23.6, mix(206.4, 207.2, u)], [-29.2, 25.2, 216.7], tall ? 0.82 : 0.8)
    } },
  ],
}
