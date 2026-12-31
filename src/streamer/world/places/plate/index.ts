import { mouths } from '../../isle/mouth'
import type { Place } from '../../types'
import { desk } from './desk'
import { plateFirst } from './first'
import { TOP } from './ground'
import { loners, marks } from './marks'
import { HOUSES_AT, LANE, NORTH, STAIRS, TITLE, WALL } from './plan'
import { scraps } from './scraps'
import { arrow } from './tidy'
import { todo } from './todo'

/** CAR GAME (1). Whoever tidies up here comes after what there is to tidy, and what lies about here with him: on Big Cheese's own page nobody waits for them (places/first.ts). */
export const plate: Place = {
  ...plateFirst,
  *more(site) {
    marks(site)
    site.draw(scraps, { seen: 64, flat: true })
    loners(site)
    desk(site)
    yield
    site.actor(arrow({ title: { at: [TITLE.x, TOP, TITLE.z], look: NORTH + Math.PI }, isBox: (w, i) => w.loose[i].kind.id.startsWith('box '), houses: HOUSES_AT.map((_, i) => `plate.town.${i}`), middle: [WALL.x - 6, TOP, 232] }))
    todo(site, -54, 200)
    mouths(site, 'plate.space.mouths', [{ at: [LANE.x, TOP, LANE.from + 1], yaw: NORTH, seen: [LANE.x, TOP, LANE.edge + 3], deep: 24 }],
      // Right here a letter shoves him in his first minute (isle/first): that he saves himself is his own.
      (s) => s.ride.kind === 'wheel' && !s.ride.trouble)
    mouths(site, 'plate.stairs.mouths', [{ at: [STAIRS.x1 + 0.6, TOP, STAIRS.z], yaw: Math.PI, seen: [STAIRS.x1 - 5, TOP, STAIRS.z], deep: 32, most: 7 }])
  },
}
