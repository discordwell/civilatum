import type { Input, State } from '../../types'
import { along } from './hands'
import type { Directed } from './told'

/** From the shelf in the cellar out over the yard, down to the edge, up the root, along the bench, and over the gap to the bell. */
const WAY = [
  [9, -20], [9.5, 6], [12.5, 30], [14, 47], [14, 60], [12, 76], [5, 93], [-2, 108], [-2.5, 122], [3.5, 138], [7.5, 152], [6, 166], [2.4, 180], [0.5, 192], [-0.6, 197], [-1.9, 202.4], [-4.4, 207.4], [-8.4, 212], [-13.6, 215.6], [-19, 217], [-30, 217.4], [-43, 217.4],
  [-50, 217.4], [-57.5, 217.4], [-65, 217.4], [-72.6, 217.3], [-75, 217],
] as const
// At the cross he lets go. Until 622 he sleeps, and wakes by himself.
const keys = () => {
  const rolls = along(WAY, 8.4)
  return (s: State, i: number): Input => (i < 624 || s.ride.at[0] < -69.6 ? {} : rolls(s, i))
}
export const morning: Directed = {
  name: 'morning', card: false,
  runs: {
    wakes: { play: 'alp', at: 'start', long: 240, seed: 1, meets: [], keys },
    rolls: { play: 'alp', at: 'start', long: 3110, seed: 1, meets: [['bell', 1213], ['bell', 3001]], keys },
  },
  // Two eyes in a cheese; and then he is on his way. (Of a run the last forty seconds can be told.)
  takes: [{ run: 'wakes', from: 36, to: 214 }, { run: 'rolls', from: 730, to: 3100 }],
}
