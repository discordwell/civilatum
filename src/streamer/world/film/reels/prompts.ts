import type { Rules } from '../../games/bigCheese/rules'
import type { Directed } from './told'

/** Down the mountain on a till roll, past everything he ever asked for. */
export const prompts: Directed = {
  name: 'prompts',
  runs: {
    down: {
      at: 'heap.roll', long: 460, seed: 1, meets: [['bloom', 1], ['tonk', 365]],
      set(s) {
        ;(s.game as Rules).day!.now = 0.42
      },
      keys: () => () => ({ drive: 1 }),
    },
  },
  takes: [{ run: 'down', from: 4, to: 398 }],
}
