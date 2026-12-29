import { along, box, hex, tube, turned } from '../../../deadwatch/ending/mesh'
import type { Site, V3 } from '../../types'
import { bear } from './shape'

// The tape measure: its case stands on the terrace, its band hangs in a bow down to the foot. Whoever rolls onto the end of it
// is wound in with it.

const SIDE = 63
export const BOW: readonly V3[] = [[94.5, 7.1], [91, 7.25], [88, 7.9], [84, 11.4], [78, 18.6], [70, 26.2], [60, 33], [49, 38.4], [39, 42.2], [33.5, 43.6]].map(([r, y]) => bear(SIDE, r!, y!))

export function tape(site: Site): void {
  const yellow = hex(0xffbd17)
  site.rail({ id: 'heap.tape', kind: 'slide', points: BOW, reach: 2.2, push: 18, keen: 0.4 })
  site.draw((s) => {
    box(s, turned(bear(SIDE, 30, 44.5), (153 * Math.PI) / 180), [4.5, 4.5, 2.5], yellow)
    tube(s, along(BOW.map(([x, y, z]): V3 => [x, y - 0.06, z]), () => 0.05, [0, 1, 0], 24), { c: yellow, segs: 4, square: 8 })
  }, { seen: 900 })
}
