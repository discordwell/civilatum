import type { Place } from '../../types'
import { land } from './land'
import { LONG, POINTS, TOP } from './line'
import { rides } from './rides'
import { rug } from './rug'
import { belt, FOOT, ROADS } from './ways'

/** One road made for the hand: up on the belt of a till, down on a rug that somebody has thrown away, and again. */
export const runner: Place = {
  id: 'runner', file: 'just the road', x: -124, z: 224, rx: 62, rz: 58, land, roads: ROADS,
  *build(site) {
    site.draw(rug, { solid: true, floor: 'cloth', seen: 600 })
    yield
    const rail = belt(site.land(FOOT.x, FOOT.z) + 0.2)
    site.rail(rail)
    site.actor(rides)
    site.way({ id: 'road', points: POINTS.filter((_, i) => i % 4 === 0).map((p) => [p.x, p.y, p.z]), speed: 11 })
    site.spot('top', TOP.x, TOP.z, TOP.yaw, TOP.y + 0.1)
    site.spot('foot', FOOT.x, FOOT.z, FOOT.yaw)
    const end = POINTS.at(-1)!
    site.spot('end', end.x, end.z, end.yaw, end.y + 0.1)
    void LONG
  },
}
