import type { Place } from '../../types'
import { plateFirst } from './first'
import { TOP } from './ground'
import { HOUSES_AT, NORTH, TITLE, WALL } from './plan'
import { arrow } from './tidy'
import { todo } from './todo'

/** CAR GAME (1). Whoever tidies up here comes after what there is to tidy: on Big Cheese's own page nobody waits for him (places/first.ts). */
export const plate: Place = {
  ...plateFirst,
  more(site) {
    site.actor(arrow({ title: { at: [TITLE.x, TOP, TITLE.z], look: NORTH + Math.PI }, isBox: (w, i) => w.loose[i].kind.id.startsWith('box '), houses: HOUSES_AT.map((_, i) => `plate.town.${i}`), middle: [WALL.x - 6, TOP, 232] }))
    todo(site, -54, 200)
  },
}
