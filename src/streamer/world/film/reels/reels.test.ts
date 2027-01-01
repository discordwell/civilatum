import { expect, it } from 'vitest'
import { game as alp } from '../../games/alp'
import { bigCheese } from '../../games/bigCheese'
import { cheese } from '../../../cheese/game'
import { buildNow } from '../../land/build'
import type { Game } from '../../types'
import { REELS } from './index'
import { directed } from './told'

// The films are runs played by keys alone, on an island that everybody goes on building. Whoever moves a carton, a wire or a flamingo, or changes a number of the ride, may have changed one
// of them, and sees nothing of it where he works: it is made on another day by a script. Then the run is played anew (../../README.md, "The films somebody posts"), or the change was not meant.
const w = buildNow(bigCheese.map), above = buildNow(alp.map), games: Record<string, Game<any>> = { bigCheese, cheese, alp }

it.each(Object.keys(REELS))('%s is still what it was directed to be, and is told as it was played', (name) => {
  const work = directed(REELS[name]!, (id) => ({ w: id === 'alp' ? above : w, game: games[id]! }))
  let x = work.next()
  while (!x.done) x = work.next()
  expect(x.value.length).toBeGreaterThan(5 * 60)
}, 60_000)
