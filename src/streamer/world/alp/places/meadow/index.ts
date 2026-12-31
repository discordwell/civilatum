import { add, sub, unit } from '../../../../deadwatch/ending/mesh'
import type { Place, Site, V3 } from '../../../types'
import { bell } from '../../bells'
import { flora, land, paint, roads, THROUGH } from './ground'
import { answers } from './answers'
import { hayAt, mownSide } from './mown'
import { gregLives, lie, strap } from './ox'
import { FIELD, SPUR } from './plan'
import { rake } from './rake'
import { whoLivesHere } from './small'
import { storm } from './storm'
import { post, spring } from './tools'

// The high meadow: the largest open place on the alp and the quietest. Grass, wind, an ox.

export const meadow: Place = {
  id: 'meadow', file: 'meadow', ...FIELD, land, paint, roads, flora,
  *build(site: Site) {
    yield* ox(site)
    yield
    site.way({ id: 'through', pull: 7, points: THROUGH.map(([x, z]): V3 => [x, site.land(x, z), z]) })
    storm(site)
    site.lure({ id: 'meadow.through', at: [-88, site.land(-88, -172.4), -172.4], way: -0.45, far: 24, hits: 3 })
    site.spot('gate', -66, -184, 0)
    site.spot('view', -66, -184, 0.16)
    site.spot('clocks', -96, -176.5, -0.5)
    site.spot('hill', -36, -249, 0.1)
    site.spot('back', -22, -246.4, -1.1)
    site.lure({ id: 'meadow.greg', at: [-20.2, site.land(-20.2, -243), -243], way: -1.2, far: 24, hits: 2.4 })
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

/** Greg, and how one rides him: from the hill onto his rump, along his back, and down the strap to the bell. */
function* ox(site: Site): Generator<void> {
  const l = yield* lie(site), f = l.frame
  site.draw((s) => {
    s.room(l.hull.n / 10)
    s.data.set(l.hull.data.subarray(0, l.hull.n), s.n)
    s.n += l.hull.n
  }, { solid: 'only', floor: 'cloth' })
  site.draw((s) => strap(s, l), { seen: 420 })
  site.actor(gregLives(l))
  site.way({ id: 'back', pull: 3.4, points: [[SPUR.to[0], site.land(SPUR.to[0], SPUR.to[1]), SPUR.to[1]], ...l.crest] })
  // Down the strap he slides on his cheese, and the bell is what stops him.
  const out = (i: number, by: number): V3 => add(l.strap[i]!, unit(sub(l.strap[i]!, add(f.o, f.y, 9 + f.x[1] * 9))), by), end = out(5, 0.4)
  site.rail({ id: 'meadow.strap', kind: 'slide', reach: 2.4, keen: 0, floor: 'cloth', points: [add(l.strap[0]!, f.x, -2.2), out(0, 0.36), out(2, 0.4), out(4, 0.4), end] })
  bell(site, { id: 'greg', note: 9, size: 3.6, at: add(add(l.strap[5]!, f.z, 0.9), f.y, 0.4) })
}
