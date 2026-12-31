import { brook } from './brook'
import type { Place, Site } from '../../types'
import { BETWEEN } from '../flora/between'
import { meadow } from '../flora/clocks'
import { standIn } from '../standins'
import { hut } from './hut'
import { garden } from './garden'
import { edge } from './edge'
import { cellar, yard } from './yard'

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
  // Under the hut, and before it: its ground is not there.
  cellar,
  hut,
  yard,
  // Its rectangle is larger than it is and reaches over to the brook's: outside of its fence it changes nothing.
  garden,
  brook,
  plot('hens', -152, 100, 56, 46, [-104, 158, N]),
  edge,
  plot('tree', -190, -26, 62, 62, [-238, -50, E]),
  plot('wood', -204, -216, 84, 84, [-156, -170, W]),
  plot('meadow', -8, -196, 98, 54, [-66, -184, E]),
  plot('rocks', 132, -304, 104, 58, [84, -272, E]),
  // All that lies between them.
  { id: 'alp', file: 'alp', x: 0, z: 0, rx: 0, rz: 0, flora: BETWEEN, build(site) { site.actor(meadow); standIn('alp')(site) } },
]
