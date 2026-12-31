import type { Site } from '../../../types'
import { coloured } from './coloured'
import { brick } from './crooked'
import { canvases } from './bounce'
import { catching } from './catchers'
import { raining } from './cloud'
import { blowing } from './gusts'
import { breezy } from './high'
import { kerb } from './kerb'
import { planking } from './planks'
import { way as referee } from './referee'
import { showing } from './shows'
import { rolling } from './tyres'

export { lying } from './catchers'
export { aloft } from './high'
/** The seven acts of the way up. */
export function acts(site: Site): void {
  const mine = coloured(site)
  for (const act of [kerb, brick, planking, showing, rolling, blowing, canvases, raining, breezy]) act(mine)
  catching(mine)
  referee(mine)
}
