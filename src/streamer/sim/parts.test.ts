// What one part of the simulation counts on another part for, played through the real parts.
import { expect, it } from 'vitest'
import { MAIL_BY_ID, ROSTER } from '../content/mail'
import { createGame, dispatch, step } from './core'
import { fixtureState } from './fixtures'
import { waiting } from './systems/inbox'

// The guests wait on the inbox to say how their email ended: a guest with no email, or an email gone without a word,
// and no guest ever comes again.
it("the guests keep coming, each in turn, however the inbox ends each one's email", () => {
  const s = createGame(5)
  const wrote: string[] = []
  const ends = ['lapse', 'archive', 'accept'] as const
  for (let i = 0; i < ROSTER.length * ends.length; i++) {
    const invite = () => waiting(s).find((m) => m.kind === 'invite')
    s.guests.meter = 100
    for (let n = 0; n < 20_000 && !invite(); n++) {
      if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
      if (s.clock.phase === 'offline') dispatch(s, { type: 'clock/goLive' })
      step(s)
    }
    const m = invite()
    expect(m, `email ${i + 1}, after one ended by ${ends[(i + 2) % 3]}`).toBeDefined()
    wrote.push(MAIL_BY_ID[m!.def]!.guest!)
    const end = ends[i % 3]!
    if (end !== 'lapse') {
      dispatch(s, { type: 'inbox/open', id: m!.id })
      const choice = MAIL_BY_ID[m!.def]!.choices.findIndex((c) => c.verb === end)
      dispatch(s, { type: 'inbox/choose', id: m!.id, choice })
      expect(s.guests.visit !== null).toBe(end === 'accept')
    }
    while (invite() || s.guests.visit) step(s)
  }
  expect(new Set(wrote)).toEqual(new Set(ROSTER.map((g) => g.id)))
})

// Three jobs on hold all afternoon at $1,586, $3,758 and $5,321, each more than one of them needs: all of them waited for
// the sum of all, and the top bar, the guests' meter and chat went on calling the run out of money.
it('jobs that ran out of money go back to work one at a time, as the money for each comes in', () => {
  const s = fixtureState('agents')
  step(s) // one of them may be done this very moment
  const jobs = s.agents.terminals.filter((t) => t.job)
  expect(jobs.length).toBeGreaterThan(1)
  s.agents.terminals = jobs
  const held = (): number => jobs.filter((t) => t.job?.held).length
  // Nothing in hand until each is on hold (one that waits for an answer goes on hold once it has it).
  for (let i = 0; i < 600 && held() < jobs.length; i++) {
    s.money.balance = s.money.credit = 0
    for (const t of jobs) if (t.job?.pass.ask?.state === 'asking') dispatch(s, { type: 'agents/answer', term: t.id, allow: true })
    step(s)
  }
  expect(held()).toBe(jobs.length)
  for (let i = 0; i < 100_000 && held() === jobs.length; i++) {
    s.money.balance += 100
    step(s)
  }
  expect(held()).toBe(jobs.length - 1)
})
