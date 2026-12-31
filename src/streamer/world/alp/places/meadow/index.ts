import type { Place, Site, V3 } from '../../../types'
import { gregsBank, layGreg } from '../../folk'
import { land as alpine } from '../../height'
import { flora, land, paint, roads, THROUGH } from './ground'
import { answers } from './answers'
import { hayAt, mownSide } from './mown'
import { FIELD, GREG } from './plan'
import { rake } from './rake'
import { whoLivesHere } from './small'
import { storm } from './storm'
import { post, spring } from './tools'

// The high meadow: the largest open place on the alp and the quietest. Grass, wind, an ox.

/** He lies with his rump against the hill, and over that one gets onto him (alp/folk/greg.ts). */
const LIES = { at: [GREG.at[0], alpine(GREG.at[0], GREG.at[1]), GREG.at[1]] as V3, yaw: GREG.yaw }, bank = gregsBank(LIES)
export const meadow: Place = {
  id: 'meadow', file: 'meadow', ...FIELD, roads, flora,
  land: (x, z, y) => bank.land(x, z, land(x, z, y)),
  paint: (x, z) => paint(x, z) ?? bank.paint(x, z),
  *build(site: Site) {
    layGreg(site, LIES)
    site.way({ id: 'through', pull: 7, points: THROUGH.map(([x, z]): V3 => [x, site.land(x, z), z]) })
    storm(site)
    site.lure({ id: 'meadow.through', at: [-88, site.land(-88, -172.4), -172.4], way: -0.45, far: 24, hits: 3 })
    site.spot('gate', -66, -184, 0)
    site.spot('view', -66, -184, 0.16)
    site.spot('clocks', -96, -176.5, -0.5)
    site.spot('hill', -33, -249.5, -0.4)
    yield
    yield* mownSide(site)
    post(site)
    yield
    spring(site)
    yield
    rake(site)
    answers(site, hayAt)
    whoLivesHere(site)
  },
}
