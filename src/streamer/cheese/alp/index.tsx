import type { Edition } from '../edition'
import { saves } from '../save'
import { asks } from '../../world/games/alp/wake'
import { begun, game, rulesOf, sleeps } from './game'
import { Over } from './Over'
import { restOf, worldOf } from './world'

// The finished game on its page (../edition.ts): what people get who tap the link.
export const alp: Edition = {
  id: 'alp', game, saves: saves('alp'), worldOf, restOf, here: () => true, begun, sleeps, alone: sleeps, indoors: sleeps, Over,
  again: () => ({ level: 0, hats: [] }),
  asks: (s) => (rulesOf(s).pause ? null : asks(rulesOf(s), s)),
}
