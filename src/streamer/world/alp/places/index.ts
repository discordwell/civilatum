import { brook } from './brook'
import type { Place, Site, V3 } from '../../types'
import { BETWEEN } from '../flora/between'
import { meadow } from '../flora/clocks'
import { mown, trodden } from '../flora/sown'
import { chicks, cock, gregsBank, hen, layGreg } from '../folk'
import { land } from '../height'
import { standIn } from '../standins'
import { hut } from './hut'
import { edge } from './edge'
import { cellar, yard } from './yard'

// Each place in a folder of its own. Of two that overlap the first one has the ground. Until somebody has built one it is here, and has only its name, its middle and where one stands to look at it.

/** `who`: whoever is already there before his place is (folk/). */
const plot = (id: string, x: number, z: number, rx: number, rz: number, view: readonly [x: number, z: number, yaw: number], who?: (site: Site) => void, more?: Partial<Place>): Place => ({
  id, file: id, x, z, rx, rz, ...more,
  build(site: Site) {
    standIn(id)(site)
    who?.(site)
    site.spot('gate', view[0], view[1], view[2])
    site.spot('view', view[0], view[1], view[2])
  },
})
/** Greg, on the side of the hill. Whoever builds `meadow` takes these three along: his bank (`gregsBank`), `layGreg`, and a way to the foot of the bank. */
const GREG = { at: [-16, land(-16, -211), -211] as V3, yaw: -0.35 }
const at = (site: Site, x: number, z: number, up = 0): V3 => [x, site.land(x, z) + up, z]
function flock(site: Site): void {
  site.actor(hen({ id: 'white', at: at(site, -146, 112), yaw: 0.6, temper: 'greedy', dress: 'white', range: 26 }))
  site.actor(hen({ id: 'speckled', at: at(site, -166, 98), yaw: 2.4, temper: 'coward', dress: 'speckled', range: 24 }))
  site.actor(hen({ id: 'brown', at: at(site, -140, 90), yaw: 4, temper: 'mad', dress: 'brown', range: 26 }))
  site.actor(chicks({ at: at(site, -158, 118), home: at(site, -170, 108) }))
  // Until there is a hen house he stands on the hump behind it.
  site.actor(cock({ at: at(site, -176, 84), yaw: -0.5 }))
}
const E = 0, N = Math.PI / 2, W = Math.PI, S = -Math.PI / 2
export const PLACES: readonly Place[] = [
  // Under the hut, and before it: its ground is not there.
  cellar,
  hut,
  yard,
  brook,
  plot('garden', 158, 100, 62, 50, [92, 158, E]),
  // Where hens go nothing gets a chance to grow.
  plot('hens', -152, 100, 56, 46, [-104, 158, N], flock, { flora: [mown(-152, 102, 52, 42), trodden(-152, 104, 34, 26)] }),
  edge,
  plot('tree', -190, -26, 62, 62, [-238, -50, E]),
  plot('wood', -204, -216, 84, 84, [-156, -170, W]),
  plot('meadow', -8, -196, 98, 54, [-66, -184, E], (site) => layGreg(site, GREG), { ...gregsBank(GREG), roads: [{ id: 'to-greg', wide: 4.5, points: [[-88, -181], [-96, -204], [-92, -226], [-79, -237], [-71, -235.4]] }] }),
  plot('rocks', 132, -304, 104, 58, [84, -272, E]),
  // All that lies between them.
  { id: 'alp', file: 'alp', x: 0, z: 0, rx: 0, rz: 0, flora: BETWEEN, build(site) { site.actor(meadow); standIn('alp')(site) } },
]
