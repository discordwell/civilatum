import { islandEye } from '../../isle/eyes'
import { island } from '../../land/island'
import { underLook } from '../../places/under'
import type { Game, Input, State } from '../../types'
import { Over } from './Over'
import { begin, key, step, type Rules } from './rules'

// Big Cheese: the whole island at once. Nobody has to do anything; the button is on top of the mountain in the middle.

const game = (beta: boolean): Omit<Game<Rules>, 'id' | 'title' | 'goal'> => ({
  map: island, ride: 'wheel', style: 'trash',
  begin: (_s, _w, level) => begin(level, beta),
  step, key,
  holds: (r) => r.pause !== null,
  eye: (_r, s, w, eye) => islandEye(w, s, eye),
  look: (_r, s) => underLook(s),
  bot: (): Input => ({ drive: 1 }),
  showing: () => [],
  Over,
})
const onTop = (s: State): boolean => s.ride.at[1] > 73
const onTerrace = (s: State): boolean => s.ride.at[1] > 39.5
const one = (done: boolean): ReturnType<Game['goal']> => ({ have: Number(done), need: 1, done })
export const bigCheese: Game<Rules> = { ...game(false), id: 'bigCheese', title: 'Big Cheese 1.0', goal: (_r, s) => one(onTop(s)) }
export const bigCheeseBeta: Game<Rules> = { ...game(true), id: 'bigCheeseBeta', title: 'Big Cheese (beta)', goal: (_r, s) => one(onTerrace(s)) }
