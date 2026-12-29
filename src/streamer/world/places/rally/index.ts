import type { Place, Road, Spot } from '../../types'
import { land, paint } from './land'
import { buildTrack } from './track'
import { bankAt, GAP, LAP, stretch, trackAt, trackNear, TUNNEL } from './line'

const blue = { floor: 'road', tint: [0.243, 0.318, 0.447] } as const
const bank = (x: number, z: number) => bankAt(trackNear(x, z).s)
/** The road in three pieces, each as wide as it is. Between them lie the giant cone and the gap (track.ts). */
const roads: readonly Road[] = [
  { id: 'rally.after', wide: 13, paint: blue, steep: 14, bank, points: stretch(GAP.to + 24, 400) },
  { id: 'rally.under', wide: 11, paint: blue, reach: 5, points: stretch(400, 535) },
  { id: 'rally.home', wide: 14, paint: blue, bank, points: stretch(535, TUNNEL.mouth - 1) },
]

const flat = ({ at, yaw }: Spot): [number, number, number] => [at[0], at[2], yaw]

/** cone rally: the race track on its hill by the sea. The ducks still race: nobody told them. */
export const rally: Place = {
  id: 'rally', file: 'cone rally', x: 215, z: 110, rx: 102, rz: 108, land, paint, roads,
  build(site) {
    buildTrack(site)
    site.spot('rally', 146, 77, trackAt(10).yaw - Math.PI / 2)
    site.spot('start', ...flat(trackAt(-16, 3)))
    site.spot('view', 212, 107, 0.1)
    site.way({ id: 'lap', loop: true, points: stretch(0, LAP - 1) })
  },
}
