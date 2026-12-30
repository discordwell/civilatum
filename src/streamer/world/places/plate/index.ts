import type { Place } from '../../types'
import { desk } from './desk'
import { plateFirst } from './first'
import { TOP } from './ground'
import { loners, marks } from './marks'
import { HOUSES_AT, NORTH, TITLE, WALL } from './plan'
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
  },
}
