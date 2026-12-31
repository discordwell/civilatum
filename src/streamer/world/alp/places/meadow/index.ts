import { add, sub, unit } from '../../../../deadwatch/ending/mesh'
import type { Place, Site, V3 } from '../../../types'
import { bell } from '../../bells'
import { flora, land, paint, roads } from './ground'
import { gregLives, lie, strap } from './ox'
import { FIELD, SPUR } from './plan'

// The high meadow: the largest open place on the alp and the quietest. Grass, wind, an ox.

export const meadow: Place = {
  id: 'meadow', file: 'meadow', ...FIELD, land, paint, roads, flora,
  *build(site: Site) {
    ox(site)
    site.spot('gate', -66, -184, 0)
    site.spot('view', -66, -184, 0.16)
    site.spot('hill', -33, -249.5, -0.4)
    yield
  },
}

/** Greg, and how one rides him: from the hill onto his rump, along his back, and down the strap to the bell. */
function ox(site: Site): void {
  const l = lie(site), f = l.frame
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
