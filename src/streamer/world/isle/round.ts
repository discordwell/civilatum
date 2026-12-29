import { step } from '../ride/engine'
import type { Game, State, World } from '../types'

/**
 * The game in a machine goes on by a tick, `r` is its state. It has the island's clock and keys and none of its own: so it stands still
 * when the stream does, hears nothing that is typed into another window, and what presses W for him out there does so in here.
 */
export function stepRound(game: Game, w: World, r: State, island: State): void {
  const keys = game.input?.(r.game, r, w, island.input) ?? island.input
  if (!game.holds?.(r.game, r)) step(w, r, keys)
  game.step(r.game, r, w, keys)
}
