import type { Rules } from '../../games/bigCheese/rules'
import { along } from './hands'
import type { Directed } from './told'

/** Six ducks, a paper clip and the same cheese once more, in 1.80 s. And then the cone, for whoever goes on holding W. */
export const pitstop: Directed = {
  name: 'pitstop',
  runs: {
    lane: {
      at: 'rally.gate', long: 2200, seed: 1, meets: [['pitstop', 743], ['land', 2092]],
      set(s) {
        ;(s.game as Rules).day!.now = 0.4
      },
      // Over the zebra and into the lane he has to steer; from there on he holds nothing but W.
      keys() {
        const into = along([[166, 84.6], [176, 88.4], [185, 92.4], [194, 93], [201, 90], [206, 84]], 7.4)
        let there = false
        return (s, i) => {
          there ||= s.ride.at[0] > 203
          return there ? { drive: 1 } : into(s, i)
        }
      },
    },
  },
  // Its builder has given the box and the way out of the cone an eye of their own (places/rally/eyes.ts).
  takes: [{ run: 'lane', from: 594, to: 838 }, { run: 'lane', from: 2018, to: 2156 }],
}
