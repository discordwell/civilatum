import { lineOf } from '../../ride/rails'
import type { Place, V3 } from '../../types'
import { belt } from './belt'
import { beside } from './beside'
import { duck } from './duck'
import { ground, land } from './land'
import { POINTS, TOP } from './line'
import { both, rival } from './rival'
import { rides } from './rides'
import { rug } from './rug'
import { tyres, words } from './tyre'
import { face, road } from './views'
import { FOOT, IN, OUT, RAIL, ROADS } from './ways'

/** One road made for the hand: up on the belt of a till, down on a rug that somebody has thrown away, and again. */
export const runner: Place = {
  id: 'runner', file: 'just the road', x: -124, z: 224, rx: 62, rz: 58, land, paint: ground, roads: ROADS,
  *build(site) {
    // One rides on a plainer one than one sees.
    site.draw((s) => rug(s, false), { solid: 'only', floor: 'cloth' })
    site.draw((s) => rug(s, true), { seen: 600 })
    yield
    site.draw(tyres, { solid: true, floor: 'rubber', seen: 420 })
    site.draw(words, { seen: 130 })
    yield
    site.rail(RAIL)
    belt(site, RAIL)
    site.lens(both)
    site.lens(face(lineOf(RAIL)))
    site.lens(road)
    yield
    beside(site)
    site.actor(rides)
    site.actor(duck)
    site.actor(rival)
    site.way({ id: 'road', points: POINTS.filter((_, i) => i % 4 === 0).map((p) => [p.x, p.y, p.z]), speed: 11 })
    // For whoever goes round by himself (isle/tour.ts): from the ring, over the belt and down, and to the ring again.
    const flat = (p: { x: number; z: number }): V3 => [p.x, site.land(p.x, p.z), p.z]
    site.way({ id: 'tour', points: [...IN.map(flat), ...RAIL.points.slice(1), ...POINTS.filter((_, i) => i % 10 === 4).map((p): V3 => [p.x, p.y, p.z]), ...OUT.slice(2).map(flat)], speed: 14 })
    const end = POINTS.at(-1)!
    site.spot('top', TOP.x, TOP.z, TOP.yaw, TOP.y + 0.1)
    site.spot('view', TOP.x + 6, TOP.z - 2, TOP.yaw, TOP.y + 0.1)
    site.spot('gate', FOOT.x - Math.cos(FOOT.yaw) * 4, FOOT.z + Math.sin(FOOT.yaw) * 4, FOOT.yaw)
    site.spot('foot', FOOT.x - Math.cos(FOOT.yaw) * 8, FOOT.z + Math.sin(FOOT.yaw) * 8, FOOT.yaw)
    site.spot('end', end.x, end.z, end.yaw, end.y + 0.1)
  },
}
