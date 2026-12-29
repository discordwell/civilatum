import type { Place } from '../../types'
import { lip } from './road'

export const nothing: Place = { id: 'nothing', file: 'last exit', x: 300, z: 0, rx: 0, rz: 0, build(site) { site.draw(lip, { solid: true, seen: 900 }) } }
