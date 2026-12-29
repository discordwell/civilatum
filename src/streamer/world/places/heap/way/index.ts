import type { Site } from '../../../types'
import { blowing } from './gusts'
import { way as referee } from './referee'

export { WAY } from './on'
/** The seven acts of the way up. */
export function acts(site: Site): void {
  blowing(site)
  referee(site)
}
