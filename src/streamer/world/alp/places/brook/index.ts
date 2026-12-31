import type { Place, Site } from '../../../types'
import { bridges } from './bridges'
import { land, roads } from './land'
import { mill } from './mill'
import { ride } from './ride'
import { rocks } from './rocks'
import { made } from './water'

const N = Math.PI / 2

export const brook: Place = {
  id: 'brook', file: 'brook', x: 214, z: -90, rx: 66, rz: 170,
  runs: made, land, roads,
  *build(site: Site) {
    yield* rocks(site)
    yield* mill(site)
    yield* bridges(site)
    ride(site)
    site.spot('gate', 196, -6, N)
    site.spot('view', 196, -6, N)
    site.spot('pool', 154.4, -214, N)
    site.spot('fall', 158, -236, -0.5)
    site.spot('stones', 158, -172.4, 0)
    site.spot('trunk', 166, -135.6, 0)
    site.spot('bridge', 221, 4, 0)
  },
}
