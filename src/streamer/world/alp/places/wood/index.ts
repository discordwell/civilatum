import type { Grove, Place, Site, World } from '../../../types'
import { nothing } from '../../flora/sown'
import { anthill, colony, lies } from './anthill'
import { roots, trunk } from './bark'
import { land, PATHS } from './land'
import { larch } from './larch'
import { hollow, log } from './log'
import { mushrooms } from './mushrooms'
import { cones, drops } from './cones'
import { cutter } from './cutter'
import { carpet, floor, ground } from './floor'
import { HEDGEHOG, ROOFS, TRUNKS, WOOD } from './plan'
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
  flora: [...ROOFS.map(([x, z, r]) => nothing(x, z, r - 3)), { at: [-160, -176], size: 11, grass: 0.55, thick: 0.8, flowers: 0 }],
  *build(site: Site) {
    for (const t of TRUNKS) {
      const y = Math.min(...[0, 1, 2, 3].map((i) => site.land(t.x + Math.cos(i * 1.57) * t.r, t.z + Math.sin(i * 1.57) * t.r)))
      site.draw((s) => trunk(s, t, y), { solid: true, floor: 'wood', seen: 900 })
      site.draw((s) => roots(s, t, site.land, site.road), { solid: true, floor: 'wood', seen: 160 })
      yield
    }
    site.draw(log, { floor: 'wood', seen: 260 })
    site.draw(hollow, { solid: 'only', floor: 'wood' })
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
    site.spot('view', -156, -170, Math.PI)
  },
}
