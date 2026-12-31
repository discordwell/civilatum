import type { Place, Site } from '../../types'
import { BETWEEN } from '../flora/between'
import { meadow } from '../flora/clocks'
import { standIn } from '../standins'

// Each place in a folder of its own. Of two that overlap the first one has the ground. Until somebody has built one it is here, and has only its name, its middle and where one stands to look at it.

const plot = (id: string, x: number, z: number, rx: number, rz: number, view: readonly [x: number, z: number, yaw: number]): Place => ({
  id, file: id, x, z, rx, rz,
  build(site: Site) {
    standIn(id)(site)
    site.spot('gate', view[0], view[1], view[2])
    site.spot('view', view[0], view[1], view[2])
  },
})
const E = 0, N = Math.PI / 2, W = Math.PI, S = -Math.PI / 2
export const PLACES: readonly Place[] = [
  plot('hut', 0, 0, 62, 60, [0, -146, S]),
  plot('yard', 0, 100, 80, 44, [14, 66, S]),
  plot('brook', 214, -90, 66, 170, [196, -6, N]),
  plot('garden', 158, 100, 62, 50, [92, 158, E]),
  plot('hens', -152, 100, 56, 46, [-104, 158, N]),
  plot('edge', 0, 192, 72, 38, [2, 160, S]),
  plot('tree', -190, -26, 62, 62, [-238, -50, E]),
  plot('wood', -204, -216, 84, 84, [-156, -170, W]),
  plot('meadow', -8, -196, 98, 54, [-66, -184, E]),
  plot('rocks', 132, -304, 104, 58, [84, -272, E]),
  // All that lies between them.
  { id: 'alp', file: 'alp', x: 0, z: 0, rx: 0, rz: 0, flora: BETWEEN, build(site) {
    site.actor(meadow)
    return standIn('alp')(site)
  } },
]
