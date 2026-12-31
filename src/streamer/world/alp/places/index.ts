import { brook } from './brook'
import type { Place, Site, V3 } from '../../types'
import { meadow } from '../flora/clocks'
import { chicks, cock, hen } from '../folk'
import { folk } from '../folk/settle'
import { gameOf, SOWN } from '../game'
import { standIn } from '../standins'
import { hut } from './hut'
import { garden } from './garden'
import { edge } from './edge'
import { meadow as highMeadow } from './meadow'
import { hens } from './hens'
import { HOUSE, ROOF } from './hens/plan'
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
const at = (site: Site, x: number, z: number, up = 0): V3 => [x, site.land(x, z) + up, z]
function flock(site: Site): void {
  site.actor(hen({ id: 'white', at: at(site, -146, 112), yaw: 0.6, temper: 'greedy', dress: 'white', range: 26 }))
  site.actor(hen({ id: 'speckled', at: at(site, -166, 98), yaw: 2.4, temper: 'coward', dress: 'speckled', range: 24 }))
  site.actor(hen({ id: 'brown', at: at(site, -140, 90), yaw: 4, temper: 'mad', dress: 'brown', range: 26 }))
  site.actor(chicks({ at: at(site, -158, 118), home: at(site, -170, 108) }))
  // On the ridge, in the middle of the way to the bell, and he looks into the sun.
  site.actor(cock({ at: [(ROOF.east + ROOF.west) / 2, ROOF.ridge, HOUSE.z], yaw: -0.5 }))
}
const E = 0, N = Math.PI / 2, W = Math.PI, S = -Math.PI / 2
export const PLACES: readonly Place[] = [
  // Under the hut, and before it: its ground is not there.
  cellar,
  hut,
  yard,
  // Its rectangle is larger than it is and reaches over to the brook's: outside of its fence it changes nothing.
  garden,
  brook,
  // Its house and yard, and those who live there.
  { ...hens, *build(site) { yield* hens.build(site) ?? []; flock(site) } },
  edge,
  tree,
  plot('wood', -204, -216, 84, 84, [-156, -170, W]),
  highMeadow,
  plot('rocks', 132, -304, 104, 58, [84, -272, E]),
  // All that lies between them.
  // And what the game sets down itself (alp/game.ts).
  { ...between, flora: [...(between.flora ?? []), ...SOWN], *build(site) { site.actor(meadow); yield* between.build(site) ?? []; folk(site); gameOf(site) } },
]
