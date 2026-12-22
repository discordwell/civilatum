// What a ball at Gacha Gamblor's bet is to the channel, in one set of words: on the bet itself and under the needle.
import { STAKE_TEXT, WHY_TEXT } from '../../../content/screens'
import { stakeSize } from '../../../sim/systems/audience'
import type { GameState } from '../../../sim/types'
import { fmtInt, fmtMoney } from '../../format'

/** "small for 54k fans" */
export const stakeSays = (s: GameState): string =>
  STAKE_TEXT[stakeSize(s)].replace('{fans}', `${fmtInt(s.audience.fans / 1000)}k`)

/** "$20 a ball is small for 54k fans" */
export const stakeWords = (s: GameState): string =>
  WHY_TEXT.stake.replace('{bet}', fmtMoney(s.gacha.bet)).replace('{stake}', stakeSays(s))
