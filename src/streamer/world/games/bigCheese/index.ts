import { island } from '../../land/island'
import { arriving } from '../../isle/arrive'
import { islandEye } from '../../isle/eyes'
import type { Game, Input, State } from '../../types'
import { Over } from './Over'
import * as opening from '../../places/plate/opening'
import { begin, type Rules } from './rules'

// Big Cheese: the whole island at once. Nobody has to do anything; the button is on top of the mountain in the middle.

const game: Omit<Game<Rules>, 'id' | 'title' | 'goal'> = {
  map: island, ride: 'wheel', style: 'trash',
  begin: (s, w, level) => begin(level, opening.begin(s, w)),
  step(r, s, _w, input) {
    opening.step(r.opening, s, input)
    arriving(r.seen, s)
  },
  eye: (r, s, w, own) => islandEye(w, s, own) ?? opening.eye(r.opening, s, own),
  key: (r, name, s) => opening.key(r.opening, name, s),
  draw: (r, sink) => opening.draw(r.opening, sink),
  bot: (): Input => ({ drive: 1 }),
  showing: () => [],
  Over,
}
const onTop = (s: State): boolean => s.ride.at[1] > 73
export const bigCheese: Game<Rules> = { ...game, id: 'bigCheese', title: 'Big Cheese 1.0', goal: (_r, s) => ({ have: Number(onTop(s)), need: 1, done: onTop(s) }) }
export const bigCheeseBeta: Game<Rules> = { ...game, begin: (s, w, level) => begin(level, opening.begin(s, w, true)), id: 'bigCheeseBeta', title: 'Big Cheese (beta)', goal: (_r, s) => ({ have: Number(s.ride.at[1] > 39.5), need: 1, done: s.ride.at[1] > 39.5 }) }
