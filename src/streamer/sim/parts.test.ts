// What one part of the simulation counts on another part for, played through the real parts.
import { expect, it } from 'vitest'
import { GUEST_PARTS, MAIL_BY_ID, ROSTER } from '../content/mail'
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

// Publish waits on the audience to keep chat there. It fell all the same, from 47 to 37 in half a minute (a run played by hand,
// 2026-12-28): the floor was read after interest had gone under it.
it('nobody leaves while Publish stands on the stream and he does nothing', () => {
  const s = fixtureState('ready')
  step(s)
  const from = s.audience.interest
  for (let i = 0; i < 300; i++) step(s)
  expect(s.audience.inputs.held).toBe(true)
  expect(s.audience.interest).toBeGreaterThanOrEqual(from)
})

// The senses hand on a word as speech matching spells it (graphics is grafiks), and the guests looked for it as it is
// written: calling roon by name, or saying a word of his line, answered nothing.
it("a guest is answered by their name, as it is written or heard, and by every word their line asks for", () => {
  const s = fixtureState('midRun')
  const deaf: string[] = []
  for (const g of ROSTER)
    for (const line of [...GUEST_PARTS[g.id].hello, ...GUEST_PARTS[g.id].lines])
      for (const word of [g.id, ...g.hears, ...line.ask.keywords]) {
        const now = s.clock.sec
        const open = { id: 1, line: line.id, guest: g.id, at: now, until: now + 20 }
        s.guests.visit = { guest: g.id, startedAt: now, endsAt: now + 180, hello: true, nextAt: now + 90, open, answered: 0, missed: 0 }
        dispatch(s, { type: 'stream/heard', words: [word], final: true })
        if (s.guests.visit.open) deaf.push(`${line.id}: ${word}`)
      }
  expect(deaf).toEqual([])
})
