// What one part of the simulation counts on another part for, played through the real parts.
import { expect, it } from 'vitest'
import { MAIL_BY_ID, ROSTER } from '../content/mail'
import { createGame, dispatch, step } from './core'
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
