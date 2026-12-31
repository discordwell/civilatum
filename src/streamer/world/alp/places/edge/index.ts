import { hills, rise } from '../../../land/noise'
import type { Place } from '../../../types'

// Where the alp ends. The meadow goes down to it as to a gate, so that from the door one sees over it: cloud, and nothing before that. .drafts/streamer/units/finished/yard.md

const S = -Math.PI / 2
/** The middle of the way down, where it is at z. */
const middle = (z: number): number => 4 + 5 * Math.sin((z - 120) / 26) * rise(120, 150, z) * rise(230, 190, z)
export const edge: Place = {
  id: 'edge', file: 'edge', x: 0, z: 172, rx: 78, rz: 72,
  land(x, z, y) {
    const wide = rise(58, 15, Math.abs(x - middle(z)) + 4 * hills(x / 14, z / 14, 91))
    // The hump that was there, and then deeper with every step.
    return y - (7.2 * rise(112, 200, z) + 2.4 * rise(178, 204, z)) * wide
  },
  build(site) {
    site.spot('gate', 2, 160, S)
    site.spot('view', 2, 160, S)
  },
}
