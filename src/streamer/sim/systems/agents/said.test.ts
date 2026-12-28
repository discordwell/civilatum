// Claude's lines are the voice of the game, and the same joke for the third time ends it: "Raise script timeout to 999 s"
// came in three prompts running (testers, 2026-12-28). Whoever works on the jobs or adds a line can bring that back and
// not see it, because it takes ten minutes of play to show.
import { expect, it } from 'vitest'
import { PIVOT, TIERS } from '../../../builds'
import { createGame, dispatch, step } from '../../core'
import { TICK_SEC } from '../../types'
import { buildTo, complete } from '../build'
import type { Line } from './types'

it('Claude builds two features on end, short of money at times, and says and asks nothing twice', () => {
  const s = createGame(3)
  dispatch(s, { type: 'clock/skipTutorial' }) // day 2, the first with a terminal
  buildTo(s, TIERS[PIVOT]!.points)
  s.agents.everSent = true
  const seen = new Set<Line>()
  const done = () => complete(s, 'balance') && complete(s, 'jump')
  for (let i = 0; i < 1800 / TICK_SEC && !done(); i++) {
    if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
    if (s.clock.phase === 'offline') dispatch(s, { type: 'clock/goLive' })
    s.money.balance = i % 1000 < 30 ? 0 : 1e6 // now and then it runs out under a job: one fixed line said so, nine times a day
    s.audience.interest = 60
    const t = s.agents.terminals[0]!
    if (!t.job || t.prompt.kind === 'steer') {
      dispatch(s, { type: 'agents/mash', term: t.id, keys: 400 })
      dispatch(s, { type: 'agents/send', term: t.id })
    }
    dispatch(s, { type: 'agents/answer', term: t.id, allow: true })
    step(s)
    for (const l of t.lines) seen.add(l)
  }
  expect(done()).toBe(true)
  // The receipts and the passes only count; everything else is a line somebody wrote.
  const said = [...seen].filter((l) => l.kind !== 'receipt' && l.kind !== 'banner').map((l) => l.text)
  expect(said.length).toBeGreaterThan(100)
  expect(said.filter((x, i) => said.indexOf(x) !== i)).toEqual([])
})
