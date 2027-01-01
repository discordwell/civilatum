import type { Directed } from '../told'

/** He stands in the aisle. The door gives at 1197, the bell in it rings at 1214, and at 1306 he is out. */
const AISLE = 624, RINGS = 1214, OUT = 1306

/** It is dark, and a door stands ajar. */
export const door: Directed = {
  name: 'door',
  runs: { first: { at: 'start', play: 'alp', long: OUT + 300, seed: 1, meets: [['bell', RINGS], ['out', OUT]], keys: () => (_s, i) => (i < AISLE ? {} : { drive: 1 }) } },
  takes: [{ run: 'first', from: RINGS - 260, to: OUT + 200 }],
}
