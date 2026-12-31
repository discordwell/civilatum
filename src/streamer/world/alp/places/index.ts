import { brook } from './brook'
import { BETWEEN } from '../flora/between'
import type { Place, Site, V3 } from '../../types'
import { meadow } from '../flora/clocks'
import { chicks, cock, gregsBank, hen, layGreg } from '../folk'
import { folk } from '../folk/settle'
import { gameOf, SOWN } from '../game'
import { land } from '../height'
import { standIn } from '../standins'
import { hut } from './hut'
import { edge } from './edge'
import { cellar, yard } from './yard'
import { tree } from './tree'
import { between } from './alp'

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
  plot('hens', -152, 100, 56, 46, [-104, 158, N], flock),
  edge,
  tree,
  plot('wood', -204, -216, 84, 84, [-156, -170, W]),
  plot('meadow', -8, -196, 98, 54, [-66, -184, E], (site) => layGreg(site, GREG), { ...gregsBank(GREG), roads: [{ id: 'to-greg', wide: 4.5, points: [[-88, -181], [-94, -204], [-88, -224], [-72, -231]] }] }),
  plot('rocks', 132, -304, 104, 58, [84, -272, E]),
  // All that lies between them.
  // And what the game sets down itself (alp/game.ts).
  { ...between, flora: [...(between.flora ?? []), ...SOWN], *build(site) { site.actor(meadow); yield* between.build(site) ?? []; folk(site); gameOf(site) } },
]
