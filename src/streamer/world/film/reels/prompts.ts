import type { Rules } from '../../games/bigCheese/rules'
import type { Directed } from './told'

/** Down the mountain on a till roll, past everything he ever asked for. */
export const prompts: Directed = {
  name: 'prompts',
  runs: {
    down: {
      at: 'heap.roll', long: 460, seed: 1, meets: [['bloom', 1], ['tonk', 365]],
      set(s) {
        // Up there the evening comes in a few seconds, and in the dark nobody reads what is on them.
        ;(s.game as Rules).day = null
      },
      keys: () => () => ({ drive: 1 }),
    },
  },
  takes: [{ run: 'down', from: 4, to: 398 }],
}
