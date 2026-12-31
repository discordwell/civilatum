// (user, 2026-12-31) "Anyhow, you can continue playing; there aren't any more claude upgrades and you get a super polished version with a lot more graphical
// detail and no random slop". His game is out and he streams on: whoever builds, tests, bills, asks for a prompt or speaks of any of that asks here first.
import type { GameState } from './types'

/** He has gone on after Publish. While the game comes out (`build.launch`) and on the card after it he has not. */
export const afterwards = (s: GameState): boolean => s.shop.from !== null
