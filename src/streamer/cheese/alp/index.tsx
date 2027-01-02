import type { Edition } from '../edition'
import { choose, saves } from '../save'
import { asks } from '../../world/games/alp/wake'
import { begun, game, indoorsStill, outside, rulesOf, sleeps } from './game'
import { Over } from './Over'
import { restOf, worldOf } from './world'

// The finished game on its page (../edition.ts): what people get who tap the link.
export const alp: Edition = {
  id: 'alp', game, saves: saves('alp'), worldOf, restOf, here: () => true, begun, sleeps, alone: sleeps, Over,
  indoors(s) {
    outside.there = !sleeps(s)
    return sleeps(s)
  },
  opened() { outside.there = true },
  waits: indoorsStill,
  hand: (left) => choose({ left }),
  // The letters of the title and of the keys: they are large, and he sleeps for ten seconds.
  later: () => import('@fontsource-variable/archivo/standard.css'),
  again: () => ({ level: 0, hats: [] }),
  asks: (s) => (rulesOf(s).pause ? null : asks(rulesOf(s), s)),
}
