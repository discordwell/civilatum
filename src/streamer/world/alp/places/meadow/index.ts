import type { Place, Site, V3 } from '../../../types'
import { layGreg } from '../../folk'
import { flora, land, paint, roads, THROUGH } from './ground'
import { answers } from './answers'
import { hayAt, mownSide } from './mown'
import { FIELD, GREG } from './plan'
import { rake } from './rake'
import { whoLivesHere } from './small'
import { storm } from './storm'
import { post, spring } from './tools'

// The high meadow: the largest open place on the alp and the quietest. Grass, wind, an ox.

export const meadow: Place = {
  id: 'meadow', file: 'meadow', ...FIELD, land, paint, roads, flora,
  *build(site: Site) {
    layGreg(site, GREG)
    yield
    site.way({ id: 'through', pull: 7, points: THROUGH.map(([x, z]): V3 => [x, site.land(x, z), z]) })
    storm(site)
    site.lure({ id: 'meadow.through', at: [-88, site.land(-88, -172.4), -172.4], way: -0.45, far: 24, hits: 3 })
    site.spot('gate', -66, -184, 0)
    site.spot('top', -98, -195, 1.05)
    site.spot('view', -66, -184, 0.16)
    site.spot('clocks', -96, -176.5, -0.5)
    site.spot('hill', -52, -251, 0.83)
    site.spot('above', -24.8, -266, -1.36)
    site.spot('back', -22.2, -253, -1.38)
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
