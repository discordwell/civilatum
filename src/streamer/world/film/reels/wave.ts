import type { Rules } from '../../games/bigCheese/rules'
import type { Directed } from './told'

/** He rolls along the edge of the sea, and the great wave stands up beside him with flamingos in it. */
export const wave: Directed = {
  name: 'wave',
  runs: {
    shore: {
      at: 'coast.gate', long: 2200, seed: 1, meets: [['wave', 1306]],
      set(s) {
        ;(s.game as Rules).day!.now = 0.4
      },
      keys: () => () => ({ drive: 1 }),
    },
  },
  takes: [{ run: 'shore', from: 1290, to: 1760 }],
}
