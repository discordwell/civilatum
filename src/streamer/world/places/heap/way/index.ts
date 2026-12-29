import type { Site } from '../../../types'
import { catching } from './catchers'
import { blowing } from './gusts'
import { planking } from './planks'
import { way as referee } from './referee'

export { lying } from './catchers'
export { WAY } from './on'
/** The seven acts of the way up. */
export function acts(site: Site): void {
  planking(site)
  blowing(site)
  catching(site)
  referee(site)
}
