import { islandEye } from '../../isle/eyes'
import { postcard } from '../../isle/tour'
import { island } from '../../land/island'
import { underLook } from '../../places/under'
import type { Game, State } from '../../types'
import { shows } from './odd'
import * as oddly from './oddview'
import { Over } from './Over'
import { begin, bot, input, key, step, type Rules } from './rules'

// Big Cheese: the whole island at once. Nobody has to do anything; the button is on top of the mountain in the middle.

const game = (beta: boolean): Omit<Game<Rules>, 'id' | 'title' | 'goal'> => ({
  map: island, ride: 'wheel', style: 'trash',
  begin: (_s, _w, level) => begin(level, beta),
  input, step, key,
  holds: (r) => r.pause !== null,
  eye: (r, s, w, eye) => oddly.eye(r.odd, s, eye) ?? islandEye(w, s, eye, postcard(r.tour, s, w)),
  look: (r, s) => underLook(s) ?? oddly.look(r.odd, s),
  draw: (r, sink, s, _w, shot) => oddly.draw(r.odd, sink, s, shot),
  hero: (r, sink, s, w, shot) => oddly.him(r.odd, sink, s, w, shot),
  bot,
  showing: (r, s) => shows(r.odd, r.pause !== null, s),
  Over,
})
const onTop = (s: State): boolean => !s.auto && !s.held && s.ride.at[1] > 73 && s.ride.at[1] < 80
const onTerrace = (s: State): boolean => !s.auto && !s.held && s.ride.at[1] > 39.5 && s.ride.at[1] < 80
const one = (done: boolean): ReturnType<Game['goal']> => ({ have: Number(done), need: 1, done })
export const bigCheese: Game<Rules> = { ...game(false), id: 'bigCheese', title: 'Big Cheese 1.0', goal: (_r, s) => one(onTop(s)) }
export const bigCheeseBeta: Game<Rules> = { ...game(true), id: 'bigCheeseBeta', title: 'Big Cheese (beta)', goal: (_r, s) => one(onTerrace(s)) }
