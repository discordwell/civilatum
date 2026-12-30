import { expect, test } from 'vitest'
import { island } from '../../land/island'
import { buildNow } from '../../land/build'
import { bigCheese as game, bigCheeseBeta } from '../../games/bigCheese'
import type { Rules } from '../../games/bigCheese/rules'
import { create, step } from '../../ride'
import type { State } from '../../types'
import { buildOfTier } from '../../../builds/ladder'
import { reportBug } from '../../../builds/playtest'
import type { PlaytestInput } from '../../../builds/types'
import { createWorldTest, stepWorldTest } from '../../../builds/worldGame'
import { createGame, dispatch } from '../../../sim/core'
import { buildTo, carried } from '../../../sim/systems/build'
import { climbFrom, climbOf, partOf, PARTS } from './gate'
import { ACTS } from './way/acts'
import { beside, locate } from './way/route'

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
  // And so he does on the road up to it: 100 s of a newcomer's were gone at midnight (2026-12-29).
  const up = begin()
  const at = beside(120, 0, 0.4)
  Object.assign(up.ride, { at, yaw: locate(at)!.yaw })
  play(up, 90, 0)
  const next = begin(JSON.parse(JSON.stringify(game.keep!(up.game as Rules, up))))
  expect(locate(next.ride.at)!.d).toBeCloseTo(ACTS[2]!.from - 2.4, 0)
})

// Until 2026-12-30 the picture closed here for a moment, and a run is saved at any of them.
test('a run that was saved in the dark between the island and the climb goes on, in there and out here', () => {
  const w = buildNow(island)
  for (const to of ['in', 'out', 'top'] as const) {
    const s = create(w, { ride: game.ride, seed: 3 })
    if (to !== 'in') climbFrom(s, 0)
    step(w, s, {})
    Object.assign(s.cast['heap.gate'] as object, { iris: { to, tick: s.tick } })
    for (let i = 0; i < 300; i++) step(w, s, {})
    expect([to, climbOf(s) !== null, s.held ?? null]).toEqual([to, to === 'in', to === 'in' ? 'heap.gate' : null])
  }
})

// The world was never told that it had been reported: the menu stood there until Escape ended the playtest (2026-12-29).
test.each([['on the island', undefined], ['in the climb', 3]])('the menu without a way out is gone once it is reported, %s', (_, part) => {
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

// Which places have their colour, and where he has been, comes from the stream. Without either of them he begins before the title again, and nothing says what is missing.
test('after the first playtest of a build he falls out of the sky, each time over a place in colour where he has not been', () => {
  const w = buildNow(island)
  const s = createGame(3)
  dispatch(s, { type: 'clock/skipTutorial' })
  buildTo(s, 7_000)
  s.build.features.wheel.stamped = s.build.features.mouse.stamped = true
  const lands = (tier: 7 | 8): string | null => {
    const g = { game: tier === 7 ? bigCheeseBeta : game, w, create, step }
    const drive = createWorldTest(buildOfTier(tier), { tier, seed: 5, bugs: [], ...carried(s, tier) }, g)
    for (let i = 0; i < 480; i++) stepWorldTest(drive, g, {}, false)
    for (const m of drive.moments) if (m.kind === 'memory') s.build.memory[drive.build] = m.memory
    return drive.world.place
  }
  expect([lands(7), lands(7), lands(7), lands(8), lands(8), lands(8)]).toEqual(['plate', 'trail', 'plate', 'plate', 'rally', 'coast'])
})
