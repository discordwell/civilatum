import type { Game } from '../../types'
import { EVENING, LINGER, begin, keys, step, wake, type Evening } from './evening'
import { cannon } from '../../places/flips/cannon'
import { eye } from './eyes'
import { drawLetters } from './letters'
import { map, mapOf } from './map'
import { light } from './sun'

// All of the game but what lies over its picture: so it runs in Node too.

export type { Evening }

export const rules: Game<Evening> = {
  id: 'flipLot', title: 'Flip Lot', map, maps: mapOf, ride: 'stunt', style: 'sunset',
  begin: (s, w, level, kept) => begin(s, w, level, kept),
  keep: (r) => r.best,
  input: keys,
  step: (r, s, w, key) => step(r, s, w, key),
  holds: (r) => r.phase === 'title',
  key: (r, _key, s) => wake(r, s),
  bot: () => ({ drive: 1 }),
  goal: (r) => ({ have: 1 + Number(r.total >= r.target) + Number(r.seen), need: 3, done: r.phase === 'won', unit: 'tens' }),
  linger: LINGER,
  eye,
  look: (r) => light(r, EVENING.long),
  // They play before the first key; inside the cannon there is nothing.
  hear: (r, s) => ({ standing: r.phase === 'title', band: s.held === cannon.id ? 'none' : 'surf' }),
  draw: (r, sink) => drawLetters(r.letters, sink),
  showing: () => [],
}
