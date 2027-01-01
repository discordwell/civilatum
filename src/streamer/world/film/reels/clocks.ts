import type { Directed } from './told'

// Forty dandelion clocks have waited for somebody, and one of them takes him along. One take, as whoever plays it sees it: into the sun, up over the alp, and down to where Greg has been watching.

/** The ticks at which the first one bursts, at which he is taken, and at which he lets go. */
const BURSTS = 175, TAKEN = 330, DOWN = 1061
export const clocks: Directed = {
  name: 'clocks', card: false,
  runs: {
    // W, and Space held in the middle of it.
    blows: { play: 'alp', at: 'meadow.clocks', long: 1235, seed: 1, meets: [['clocks', BURSTS], ['lofted', TAKEN], ['silk', DOWN]], keys: () => (_s, i) => ({ drive: i < TAKEN ? 1 : 0, jump: i >= TAKEN - 16 && i < TAKEN + 6 }) },
  },
  takes: [{ run: 'blows', from: BURSTS - 75, to: 1230 }],
}
