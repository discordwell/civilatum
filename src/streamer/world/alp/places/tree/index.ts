import type { Place } from '../../../types'
import type { Crown } from '../../flora/leaves'
import { grow } from './grow'
import { TREE, VIEW } from './plan'
import { limbs, trunk, twigs } from './wood'

// The old apple tree. What everything of it is and where: plan.ts.

function* crown(): Generator<void, Crown> {
  const g = yield* grow()
  yield
  return { sprays: g.sprays, twigs: twigs(g), now: () => ({ give: [0, 0, 0], shaken: [0, 0, 0, 0, 0] }) }
}

export const tree: Place = {
  id: 'tree', file: 'tree', ...TREE, crown,
  *build(site) {
    const g = yield* grow()
    site.draw(trunk, { solid: true, floor: 'wood', seen: 900 })
    yield
    site.draw((s) => limbs(s, g), { solid: true, floor: 'wood', seen: 900 })
    site.spot('gate', VIEW.x, VIEW.z, -0.58)
    site.spot('view', VIEW.x, VIEW.z, -0.58)
  },
}
