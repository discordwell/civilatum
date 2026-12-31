import type { Place } from '../../../types'
import { BETWEEN } from '../../flora/between'
import { standIn } from '../../standins'
import { fence } from './fences'
import { mark } from './on'
import { stones } from './stones'

// The way: the round and all that lies between the places. What one goes to stands in the others; three quarters of the time one is here.

export const between: Place = {
  id: 'alp', file: 'alp', x: 0, z: 0, rx: 0, rz: 0, flora: BETWEEN,
  *build(site) {
    standIn('alp')(site)
    yield
    yield* fence(site, mark(150, 185), 90, 8.5, 1, { falls: 4 })
    stones(site)
    yield
  },
}
