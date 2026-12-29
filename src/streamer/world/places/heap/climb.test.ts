import { expect, test } from 'vitest'
import { island } from '../../land/island'
import { buildNow } from '../../land/build'
import { bigCheese as game } from '../../games/bigCheese'
import type { Rules } from '../../games/bigCheese/rules'
import { create, step } from '../../ride'
import type { State } from '../../types'
import { buildOfTier } from '../../../builds/ladder'
import { reportBug } from '../../../builds/playtest'
import type { PlaytestInput } from '../../../builds/types'
import { createWorldTest, stepWorldTest } from '../../../builds/worldGame'
import { climbFrom, climbOf, partOf, PARTS } from './gate'

// Esc and midnight had put him back at the foot of the mountain, a minute's ride before the gap he was at (2026-12-29).
test('he goes on with the climb in the part of it he had got to, and the parts he gets behind him count', () => {
  const w = buildNow(island)
  const begin = (kept?: unknown): State => {
    const s = create(w, { ride: game.ride, seed: 3 })
    s.game = game.begin(s, w, 0, kept)
    return s
  }
  const play = (s: State, ticks: number, drive: number): void => {
    for (let i = 0; i < ticks; i++) {
      step(w, s, { drive })
      game.step(s.game as Rules, s, w, { drive })
    }
  }
  const s = begin()
  climbFrom(s, 1)
  play(s, 60, 0)
  expect(partOf(s)).toBe(1)
  // Up to the next part by his own bot.
  for (let i = 0; i < 60 * 60 && partOf(s) < 2; i++) {
    const keys = game.bot(s.game as Rules, s, w)
    step(w, s, keys)
    game.step(s.game as Rules, s, w, keys)
  }
  expect(game.marks!(s.game as Rules, s)).toBeGreaterThan(0)
  const again = begin(JSON.parse(JSON.stringify(game.keep!(s.game as Rules, s))))
  play(again, 120, 0)
  expect(climbOf(again)!.x).toBeCloseTo(PARTS[2], 0)
})

// The world was never told that it had been reported: the menu stood there until Escape ended the playtest (2026-12-29).
test.each([['on the island', 0], ['in the climb', 3]])('the menu without a way out is gone once it is reported, %s', (_, part) => {
  const g = { game, w: buildNow(island), create, step }
  const input = { tier: 8, seed: 5, bugs: ['pauseSoftlock'], memory: { seen: ['plate'], brought: [], part } } as PlaytestInput
  const s = createWorldTest(buildOfTier(8), input, g)
  const stuck = (): boolean => !!climbOf(s.world)?.menu || !!(s.world.game as Rules).pause
  for (let i = 0; i < 3600 && !stuck(); i++) stepWorldTest(s, g, { drive: 1 }, false)
  for (let i = 0; i < 30; i++) stepWorldTest(s, g, { drive: 1 }, false)
  expect(stuck()).toBe(true)
  expect(reportBug(s)).toEqual(['pauseSoftlock'])
  for (let i = 0; i < 60; i++) stepWorldTest(s, g, { drive: 1 }, false)
  expect(stuck()).toBe(false)
})
