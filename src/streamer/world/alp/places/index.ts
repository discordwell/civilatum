import { brook } from './brook'
import { wood } from './wood'
import type { Place, Site, V3 } from '../../types'
import { meadow } from '../flora/clocks'
import { chicks } from '../folk'
import { folk } from '../folk/settle'
import { gameOf, SOWN } from '../game'
import { CLEAR, hats } from '../hats'
import { hut } from './hut'
import { garden } from './garden'
import { edge } from './edge'
import { meadow as highMeadow } from './meadow'
import { hens } from './hens'
import { flockOf } from './hens/flock'
import { cellar, yard } from './yard'
import { tree } from './tree'
import { between } from './alp'
import { rocks } from './rocks'

// Each place in a folder of its own. Of two that overlap the first one has the ground. Until somebody has built one it is here, and has only its name, its middle and where one stands to look at it.

/** `who`: whoever is already there before his place is (folk/). */
const plot = (id: string, x: number, z: number, rx: number, rz: number, view: readonly [x: number, z: number, yaw: number], who?: (site: Site) => void, more?: Partial<Place>): Place => ({
  id, file: id, x, z, rx, rz, ...more,
  build(site: Site) {
    who?.(site)
    site.spot('gate', view[0], view[1], view[2])
    site.spot('view', view[0], view[1], view[2])
  },
})
const at = (site: Site, x: number, z: number, up = 0): V3 => [x, site.land(x, z) + up, z]
/** Five chicks under the hens, who are the yard's own (hens/flock.ts): their place for the night is under the white one. */
function brood(site: Site): void { site.actor(chicks({ at: at(site, -158, 118), home: at(site, -170, 108), among: (s) => flockOf(s)?.hens ?? [] })) }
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
  { ...hens, *build(site) { yield* hens.build(site) ?? []; brood(site) } },
  edge,
  tree,
  wood,
  highMeadow,
  rocks,
  // All that lies between them.
  // And what the game sets down itself (alp/game.ts).
  { ...between, flora: [...(between.flora ?? []), ...SOWN, ...CLEAR], *build(site) { site.actor(meadow); yield* between.build(site) ?? []; hats(site); folk(site); gameOf(site) } },
]
