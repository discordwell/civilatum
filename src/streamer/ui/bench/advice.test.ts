// The bench's advice reads what the shop, the agents, the build and the money own: change any of them and the bench can
// tell a player that nothing is left, or to buy a fourth terminal with three standing still, and nobody sees it.
import { expect, it } from 'vitest'
import { dispatch, step } from '../../sim/core'
import { fixtureState } from '../../sim/fixtures'
import { UNLOCKS, unlockStatus } from '../../sim/systems/agents'
import { buildTo } from '../../sim/systems/build'
import type { GameState } from '../../sim/types'
import { TICK_SEC } from '../../sim/types'
import { advice, setupOf } from './levers'
import { benchBack } from './wayBack'

/** A bench with this much built, an ordinary day of 1,300 points behind it, and this much in hand. */
const day6 = fixtureState('bench')
function bench(points: number, money: number): GameState {
  const s = structuredClone(day6)
  buildTo(s, points)
  s.build.yesterday = { ...s.build.yesterday!, points: 1_300 }
  s.money.balance = money
  return s
}

// verify-money-w3t-r1: $64,756 in hand, Fast off and the Swarm on sale, and the bench said nothing was left to buy or turn
// on, for two days in the middle of the run: it weighed whole days only.
it('while a stream or more of building is left, the bench names what to do next or what to save for', () => {
  for (const money of [15_000, 60_000, 150_000])
    for (let points = 1_000; points <= 8_500; points += 500) {
      const s = bench(points, money)
      expect(UNLOCKS.some((u) => unlockStatus(s, u.id) === 'open')).toBe(true)
      const tip = advice(s, setupOf(s))!
      expect(tip.lever ?? tip.wanting, `${points} points, ${money} in hand`).not.toBeNull()
      expect(tip.maxed, `${points} points, ${money} in hand`).toBeFalsy()
    }
})

// verify-money-w3t-r1: three jobs on hold all afternoon at $1,586, $3,758 and $5,321, each more than one of them needs,
// and the next bench named a fourth terminal.
it('jobs that ran out of money go back to work one at a time, and the bench names no purchase before one can', () => {
  const s = fixtureState('agents')
  while (s.agents.terminals.filter((t) => t.job).length < 2) step(s, TICK_SEC)
  const waiting = (): number => s.agents.terminals.filter((t) => t.job?.wait === 'money').length
  const jobs = s.agents.terminals.filter((t) => t.job)
  s.agents.terminals = jobs
  // Nothing in hand until each has stopped for it (one that waits for an answer or an agent stops once it goes on).
  for (let i = 0; i < 600 && waiting() < jobs.length; i++) {
    s.money.balance = s.money.credit = 0
    for (const t of jobs) if (t.job?.pass?.ask?.state === 'asking') dispatch(s, { type: 'agents/answer', term: t.id, allow: true })
    step(s, TICK_SEC)
  }
  expect(waiting()).toBe(jobs.length)

  const night = structuredClone(s)
  dispatch(night, { type: 'clock/endStream' })
  dispatch(night, { type: 'clock/nextDay' })
  night.money.balance = 100
  expect(benchBack(night)).not.toBeNull()
  const tip = advice(night, setupOf(night))
  expect(tip?.lever ?? tip?.wanting ?? null).toBeNull()

  // The money comes in a little at a time: the first goes back to work while the others still wait.
  for (let i = 0; i < 100_000 && waiting() === jobs.length; i++) {
    s.money.balance += 100
    step(s, TICK_SEC)
  }
  expect(waiting()).toBe(jobs.length - 1)
})
