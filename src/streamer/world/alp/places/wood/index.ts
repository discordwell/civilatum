import type { Grove, Place, Site, World } from '../../../types'
import { narrow } from '../../../ride/narrow'
import { nothing, trodden } from '../../flora/sown'
import { anthill, colony, lies } from './anthill'
import { core, roots, trunk } from './bark'
import { DOWN, land, PATHS } from './land'
import { larch } from './larch'
import { hollow, log, LOGAXIS } from './log'
import { mushrooms } from './mushrooms'
import { cones, drops } from './cones'
import { cutter } from './cutter'
import { carpet, floor, ground } from './floor'
import { HEDGEHOG, inLog, LOG, LOGWAY, ROOFS, TRUNKS, WOOD } from './plan'
import { standing } from './sown'
import { squirrels } from './squirrel'
import { threads, web } from './web'

function* grove({ land }: World): Generator<void, Grove> {
  const on = yield* floor(land)
  return { floor: on, standing: yield* standing(land, on), web: threads(), ants: colony(), hill: lies(ground(land).y) }
}

export const wood: Place = {
  id: 'wood', file: 'wood', ...WOOD, grove, land, roads: PATHS,
  paint: (x, z) => (carpet(x, z) > 0.45 ? { floor: 'dirt', tint: [0.4, 0.28, 0.2] } : null),
  // Nothing stands between the postcard's eye and the wood.
  flora: [...ROOFS.map(([x, z, r]) => nothing(x, z, r - 3)), { at: [-160, -176], size: 11, grass: 0.55, thick: 0.8, flowers: 0 },
    // Nor in the sawdust, under what is stacked, and where one comes down. (Clocks had burst before the lens on the way.)
    // Under the bell it is low: one has to see that from the round.
    { at: [-136, -188], size: 13, grass: 0.7, flowers: 0.4 },
    nothing(-232, -288, 21, 18), nothing(-206, -275, 9), { ...trodden(-199, -288, 30, 6), flowers: 0 }, { ...nothing(-240, -260, 5), along: DOWN }],
  // In the log it is loud, and everything else far away.
  hear(s) { const [ahead, aside] = inLog(s.ride.at[0], s.ride.at[2]); return aside < LOG.in && ahead > 1 && ahead < LOGWAY.l - 1 && s.ride.at[1] < 79 ? { dull: 0.28 } : null },
  *build(site: Site) {
    for (const t of TRUNKS) {
      const y = Math.min(...[0, 1, 2, 3].map((i) => site.land(t.x + Math.cos(i * 1.57) * t.r, t.z + Math.sin(i * 1.57) * t.r)))
      site.draw((s) => trunk(s, t, y), { floor: 'wood', seen: 900 })
      site.draw((s) => core(s, t, y), { solid: 'only', floor: 'wood' })
      site.draw((s) => roots(s, t, site.land, site.road), { solid: true, floor: 'wood', seen: 160 })
      yield
    }
    site.draw(log, { floor: 'wood', seen: 260 })
    site.draw(hollow, { solid: 'only', floor: 'wood' })
    // The eye goes through it behind him.
    narrow({ x: (LOG.from[0] + LOG.to[0]) / 2, z: (LOG.from[1] + LOG.to[1]) / 2, yaw: LOGAXIS.yaw, wide: 2 * LOG.in, long: LOGWAY.l, low: 4.9 })
    mushrooms(site)
    yield
    yield* cutter(site)
    anthill(site)
    web(site)
    larch(site)
    cones(site)
    squirrels(site, drops)
    yield
    site.spot('hedgehog.home', HEDGEHOG.x, HEDGEHOG.z, HEDGEHOG.yaw)
    site.spot('gate', -156, -170, Math.PI)
    // A little to the right of the path: less sky, more wood.
    site.spot('view', -156, -170, Math.PI - 0.34)
    // Whoever turns towards the fly agaric gets in.
    site.lure({ id: 'wood.in', at: [-184, site.land(-184, -167.5), -167.5], way: Math.PI, far: 30, hits: 4 })
  },
}
