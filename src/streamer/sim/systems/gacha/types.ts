// Gacha Gamblor in the sim (stream.md 10, SPEC 9): the machine lives in the state, a spin is an action that charges
// the bet and lets the engine decide every ball at once, and each ball banks its payout when it lands. The window
// replays the falls the engine decided; it decides nothing.
import type { BigWin } from '../../../gacha/bigwin'
import type { GachaMachine, Side } from '../../../gacha/types'
import type { DuelState } from './duel'

export interface GachaState {
  /** The engine's machine: its deck, its dice and the balls decided and not yet landed. Clock is clock.sec. */
  machine: GachaMachine
  /** Dollars a ball: one of the open bets. */
  bet: number
  /** How many rungs of the bet ladder are open, 1..4. They open with fans and stay open. */
  open: number
  autoOwned: boolean // Claude Auto-Spin is bought
  /** Claude Auto-Spin's switch. It starts on, so it drops as soon as it is bought. */
  auto: boolean
  /** The player's own bet, while Claude has gone down from it to save money; null while the bet is the player's. */
  own: number | null
  /** The player has raised the bet himself with too little money for it: Claude plays it nearly to the end. */
  insists: boolean
  /** When the player last dropped a ball by hand this stream, at clock sec; null before the first. */
  handAt: number | null
  /** Today's last big win: it plays for BIG_WIN_SEC, and the next Legendary's waits until it has rested. */
  bigWin: BigWin | null
  /** The day's most money from one ball that viewers saw: the night plays its show again. */
  best: BigWin | null
  /** The run's most money from one ball. */
  most: number
  /** He spent himself broke at the machine and chat saw it; clears when the money comes back. */
  broke: boolean
  /** Left or right: the player against Gamblor's face. */
  duel: DuelState
}

export type GachaAction =
  | { type: 'gacha/spin'; count: 1 | 10 } // the Spin and ×10 buttons, Space and X, a click on the focused board
  | { type: 'gacha/call'; side: Side } // left or right, and the ball: the arrow keys, a press on that half of the board
  | { type: 'gacha/bet'; bet: number } // pick an open bet
  | { type: 'gacha/buyAuto' } // buy Claude Auto-Spin, for GACHA.autoPrice
  | { type: 'gacha/auto'; on: boolean } // switch it, once it is bought

export type GachaEvent =
  | { type: 'gacha/unlocked'; bet: number } // the channel grew enough for a bigger bet
  | { type: 'gacha/bigBall'; lost: number } // a ball that is a show for this channel landed: what it lost, if anything
  /** A called ball is down. `was`: how many in a row before it; `teeth`: he lied; `read`: the call is what his face said. */
  | { type: 'gacha/called'; side: Side; right: boolean; was: number; middle: boolean; teeth: boolean; read: boolean }
  | { type: 'gacha/closed'; times: number } // DUEL.closes in a row: he has closed the shop, for the so many-th time today
  | { type: 'gacha/saves'; bet: number } // Claude has gone down to this bet, because the money is short

export interface GachaTypes {
  slice: GachaState
  action: GachaAction
  event: GachaEvent
}
