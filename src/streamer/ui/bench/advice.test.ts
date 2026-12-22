// The bench's advice reads what the shop, the agents, the build and the money own: change any of them and the bench can
// tell a player that nothing is left, or to buy a fourth terminal with three standing still, and nobody sees it.
import { expect, it } from 'vitest'
import { dispatch, step } from '../../sim/core'
import { fixtureState } from '../../sim/fixtures'
import { TICK_SEC } from '../../sim/types'
import { advice, setupOf } from './levers'
import { benchBack } from './wayBack'

// verify-money-w3t-r1: three jobs on hold all afternoon at $1,586, $3,758 and $5,321, each more than one of them needs,
// and the next bench named a fourth terminal.
it('jobs that ran out of money go back to work one at a time, and the bench names no purchase before one can', () => {
  const s = fixtureState('agents')
  while (s.agents.terminals.filter((t) => t.job).length < 2) step(s, TICK_SEC)
  const waiting = (): number => s.agents.terminals.filter((t) => t.job?.wait === 'money').length
  const jobs = s.agents.terminals.filter((t) => t.job)
  s.agents.terminals = jobs
  s.money.balance = s.money.credit = 0
  step(s, TICK_SEC)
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
