import { besides } from '../../alp/path'
import { ROUND } from '../../alp/ways'
import type { Directed } from './told'

// The best ride on the alp, as anybody has it who holds W and does nothing else: out of the wood over the clouds, round the great bend, past the tree, and down to the hens.

/** So many metres along the round he sets out (alp/path.ts). */
const FROM = 1012
const { x, z, y, yaw } = besides(ROUND, FROM)
export const downhill: Directed = {
  name: 'downhill', card: false,
  // (Nothing it has to meet: whoever mends the way may have him come out of a bend a little later, and it is the same film. Of a run the last forty seconds can be told.)
  runs: { rolls: { play: 'alp', at: [x, z, (yaw * 180) / Math.PI, y + 0.5], long: 2390, seed: 1, meets: [], keys: () => () => ({ drive: 1 }) } },
  takes: [{ run: 'rolls', from: 130, to: 2380 }],
}
