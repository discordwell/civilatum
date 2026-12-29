// Maple Drive: ten houses, a man who mows, and somebody who gives away his boxes.
import type { Place } from '../../types'
import { asphalt, bridge, kerbs, lines } from './road'
import { FROM, GAP, LONG } from './way'

export const street: Place = {
  id: 'street', file: 'last exit', x: -420, z: 0, rx: 0, rz: 0,
  *build(site) {
    site.draw((s) => asphalt(s, 0, GAP.from), { solid: true, floor: 'road', seen: 900 })
    site.draw((s) => asphalt(s, GAP.to, LONG), { solid: true, floor: 'road', seen: 900 })
    yield
    site.draw(lines, { seen: 260 })
    site.draw((s) => kerbs(s, []), { solid: true, seen: 260 })
    site.draw(bridge, { solid: true, seen: 500 })
    void FROM
  },
}
