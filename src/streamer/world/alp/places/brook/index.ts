import type { Place, Site } from '../../../types'
import { STONES } from './stones'
import { made } from './water'

const N = Math.PI / 2

export const brook: Place = {
  id: 'brook', file: 'brook', x: 214, z: -90, rx: 66, rz: 170,
  runs: made,
  build(site: Site) {
    void STONES
    site.spot('gate', 196, -6, N)
    site.spot('view', 196, -6, N)
  },
}
