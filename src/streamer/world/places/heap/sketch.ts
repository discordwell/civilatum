import { box, facing, hex, rod } from '../../../deadwatch/ending/mesh'
import type { Site, V3 } from '../../types'
import { bear } from './shape'

/** The big faces as plain boxes, until each has its file. */
export function sketch(site: Site): void {
  const glass = hex(0x9fd8f2)
  // East: the ruler.
  site.draw((s) => {
    const [a, b] = [bear(100, 28, 40.4), bear(100, 53, 40.4)]
    box(s, facing([(a[0] + b[0]) / 2, 40.4, (a[2] + b[2]) / 2], [b[0] - a[0], 0, b[2] - a[2]]), [0.6, 0.06, 12.5], hex(0xe9a04a))
  }, { seen: 900 })
  // West: the bottle.
  site.draw((s) => {
    const neck: V3 = [-76, 11.5, 21]
    rod(s, [-62, 15.5, 8], [-71, 13.4, 16.5], 4.5, glass, 0, 14)
    rod(s, [-71, 13.4, 16.5], neck, 1.8, glass, 0, 10)
  }, { seen: 900 })
}
