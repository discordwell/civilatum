// Each game steps its own rules while it holds the world still (types.ts `holds`), so each has to leave its own clocks alone then.
// Cone Rally did not: a pause of 90 s was 90 s in the best time (2026-12-28).
import { expect, it } from 'vitest'
import { buildNow } from '../land/build'
import { create, step } from '../ride'
import type { Game, Input, State, World } from '../types'
import { GAMES } from './index'

function begin(game: Game<any>, w: World): State {
  const s = create(w, { ride: game.ride, seed: 5, bugs: [] })
  s.game = game.begin(s, w, 0)
  return s
}
/** So many ticks, as builds/worldGame.ts has them. */
function play(game: Game<any>, w: World, s: State, ticks: number, keys: () => Input): void {
  for (let i = 0; i < ticks; i++) {
    const key = keys()
    if (!game.holds?.(s.game, s)) step(w, s, game.input?.(s.game, s, w, key) ?? key)
    game.step(s.game, s, w, key)
  }
}

it.each(Object.entries(GAMES))('%s: nothing goes on behind the pause', async (_, load) => {
  const game = await load(), w = buildNow(game.maps?.(0) ?? game.map)
  for (const seconds of [0.5, 8]) {
    const s = begin(game, w)
    // Past its title, if it has one.
    if (game.holds?.(s.game, s)) game.key?.(s.game, 'Enter', s, w)
    play(game, w, s, seconds * 60, () => game.bot(s.game, s, w))
    game.key?.(s.game, 'p', s, w)
    // Trail West has no pause.
    if (!game.holds?.(s.game, s)) continue
    const was = JSON.stringify(s)
    play(game, w, s, 300, () => ({ drive: 1 }))
    expect(JSON.stringify(s)).toBe(was)
  }
})
