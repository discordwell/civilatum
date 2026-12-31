import type { Rules } from '../../games/bigCheese/rules'
import type { Directed } from './told'

/** Six ducks, a paper clip and the same cheese once more, in 1.80 s. And then the cone, for whoever goes on holding W. */
export const pitstop: Directed = {
  name: 'pitstop',
  runs: {
    lane: {
      at: 'rally.gate', long: 2200, seed: 1, meets: [['pitstop', 733], ['land', 2066]],
      set(s) {
        ;(s.game as Rules).day!.now = 0.4
      },
      keys: () => () => ({ drive: 1 }),
    },
  },
  // Its builder has given the box and the way out of the cone an eye of their own (places/rally/eyes.ts).
  takes: [{ run: 'lane', from: 552, to: 828 }, { run: 'lane', from: 1968, to: 2116 }],
}
