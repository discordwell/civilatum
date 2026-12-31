import { mouths } from '../../../isle/mouth'
import type { Site, State, V3 } from '../../../types'
import { BENCH } from './bench'
import { BELLY } from './cans'
import { BOARD } from './water'

// How he is helped in the yard, and never told. Whoever holds nothing but W goes out at the door, over the stones and down the way to the edge. Whoever has turned to something is brought onto it.

const toward = (a: V3, b: V3): number => Math.atan2(a[2] - b[2], b[0] - a[0])
/** He has steered on his way here, and does not only roll along. */
const means = (s: State): boolean => s.ride.kind === 'wheel' && s.tick - (s.ride.meant ?? -9999) < 260
export function leads(site: Site): void {
  site.way({ id: 'out', points: [[13.6, 22.1, 52], [13, 22.1, 66], [9.5, 22.1, 80], [3, 22.1, 93], [-2, 22.1, 105], [-4, 22, 118]], pull: 8 })
  const [a, b] = BOARD, [c, d] = BELLY.points as readonly [V3, V3]
  mouths(site, 'yard.board.mouth', [{ at: [a[0], 22.2, a[2]], yaw: toward(a, b), seen: [(a[0] + b[0]) / 2, 22.2, (a[2] + b[2]) / 2], deep: 23, run: 4, most: 6.5, least: 3 }], means)
  mouths(site, 'yard.can.mouth', [{ at: c, yaw: toward(c, d), seen: [32, 22.2, 60.4], deep: 20, run: 4, least: 4 }], means)
  mouths(site, 'yard.bench.mouth', [{ at: [BENCH.x0 - 20.6, 21.8, 52.2], yaw: 0.045, seen: [BENCH.x0 - 10, 21.8, 51.8], deep: 20, run: 4, least: 4 }], means)
}
