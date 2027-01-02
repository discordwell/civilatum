import type { V3 } from '../../../../deadwatch/ending/mesh'
import type { Site } from '../../../types'
import { hung } from '../../hung'
import { ALP } from '../../stuff'
import { cord, flowing } from './form'
import { HOOK } from './water'

// Two lanterns: one beside the cellar door, on a hook in the wall, and one on the arm of the post over the trough, where whoever rides along the rim knocks it with his helmet.

export const LAMP: V3 = [22.3, 38.6, 50.9]
export function hangs(site: Site): void {
  const iron = [0.13, 0.12, 0.115] as const, [x, y, z] = LAMP
  site.draw((s) => {
    cord(s, flowing([[x, y + 0.9, 48], [x, y + 1.1, z - 1], [x, y + 0.75, z + 0.35], [x, y + 0.05, z + 0.1], [x, y - 0.02, z - 0.25]], 4), 0.11, iron, ALP.iron, 6)
    cord(s, flowing([[x, y - 1.9, 48.1], [x, y - 0.6, z - 1.9], [x, y + 1.02, z - 1.1]], 4), 0.09, iron, ALP.iron, 6)
  }, { seen: 260 })
  hung(site, { id: 'yard.lamp', at: LAMP, pool: [LAMP[0] - 1.5, 22.2, 56], r: 13 })
  hung(site, { id: 'yard.lamp.trough', at: HOOK, pool: [HOOK[0] + 1.5, 22.2, 71], r: 14 })
  // The moth looks for it by this name (alp/folk/flyers.ts).
  site.spot('lantern', x, z, 0, y - 2.6)
}
