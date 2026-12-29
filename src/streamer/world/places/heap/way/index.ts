import type { Site } from '../../../types'
import { brick } from './crooked'
import { canvases } from './bounce'
import { catching } from './catchers'
import { raining } from './cloud'
import { blowing } from './gusts'
import { breezy } from './high'
import { planking } from './planks'
import { way as referee } from './referee'
import { rolling } from './tyres'

export { lying } from './catchers'
export { aloft } from './high'
/** The seven acts of the way up. */
export function acts(site: Site): void {
  for (const act of [brick, planking, rolling, blowing, canvases, raining, breezy]) act(site)
  catching(site)
  referee(site)
}
