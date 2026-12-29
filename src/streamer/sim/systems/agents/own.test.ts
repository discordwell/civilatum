// "Yes, and don't ask again" is a promise about every other system's questions, letters and saves, and it takes days of play to see
// one broken: a Claude who asks after all, a joke told twice, a permission that outlives midnight.
import { expect, it } from 'vitest'
import { PIVOT, TIERS } from '../../../builds'
import { ALLOWED, ALLOWED_BY_ID } from '../../../content/allowed'
import { MAIL_BY_ID } from '../../../content/mail'
import { createGame, dispatch, step } from '../../core'
import { stateProblems } from '../../testkit'
import type { GameState } from '../../types'
import { buildTo } from '../build'
import { waiting } from '../inbox'

const trusted = (s: GameState): boolean => s.agents.terminals.some((t) => t.trust)

/** A hand that prompts everybody, says yes to all of it and answers his letter, till midnight. `each`: after every tick. */
function day(s: GameState, letter: 'accept' | 'archive', each: () => void): void {
  if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
  expect(trusted(s), 'midnight takes it back').toBe(false)
  dispatch(s, { type: 'clock/goLive' })
  while (s.clock.phase === 'live') {
    s.money.balance = 1e6
    s.audience.interest = 60
    for (const t of s.agents.terminals) {
      if (!t.job || t.prompt.kind === 'steer') {
        dispatch(s, { type: 'agents/mash', term: t.id, keys: 400 })
        dispatch(s, { type: 'agents/send', term: t.id })
      }
      if (t.job?.pass.ask?.state === 'asking') dispatch(s, { type: 'agents/answer', term: t.id, allow: true, always: true })
    }
    const his = waiting(s).find((m) => m.did)
    if (his) {
      dispatch(s, { type: 'inbox/open', id: his.id })
      dispatch(s, { type: 'inbox/choose', id: his.id, choice: MAIL_BY_ID[his.def]!.choices.findIndex((c) => c.verb === letter) })
    }
    step(s)
    each()
  }
}

it('asks nothing more till midnight, tells each thing once a run and all of them in the morning', () => {
  const s = createGame(4)
  dispatch(s, { type: 'clock/skipTutorial' })
  buildTo(s, TIERS[PIVOT]!.points)
  s.agents.everSent = true
  s.clock.day = 3
  let asked = 0
  for (let i = 0; i < 5; i++) {
    const before = s.agents.own.length
    const today = s.clock.day + (s.clock.phase === 'summary' ? 1 : 0)
    day(s, i === 2 ? 'accept' : 'archive', () => {
      for (const t of s.agents.terminals) if (t.trust && t.job?.pass.ask?.state === 'asking') asked++
      if (s.clock.sec < 0.15) expect(trusted(s), 'only his letter gives it back at once').toBe(i === 2)
      const letter = s.inbox.mail.find((m) => m.did && m.day === s.clock.day)
      expect(letter !== undefined, `a letter on day ${s.clock.day}`).toBe(s.agents.own.some((o) => o.day === s.clock.day - 1))
    })
    expect(s.agents.own.slice(before).every((o) => o.day === today)).toBe(true)
  }
  expect(asked).toBe(0)
  const ids = s.agents.own.map((o) => o.id)
  expect(ids.length).toBeGreaterThan(20)
  expect(new Set(ids).size).toBe(ids.length)
  // There is one of him in the game before there are three.
  const isGuy = (id: string): boolean => ALLOWED_BY_ID[id]!.does?.do === 'guy'
  const guys = ids.filter(isGuy)
  expect(guys.length).toBeGreaterThan(1)
  expect(guys).toEqual(ALLOWED.map((x) => x.id).filter(isGuy).slice(0, guys.length))
  expect(stateProblems(s)).toEqual([])
})

it('every letter he answers for you is one that can come, and waits for an answer', () => {
  const mails = ALLOWED.flatMap(({ does }) => (does?.do === 'letter' && does.mail ? [does.mail] : []))
  expect(mails.filter((id) => !MAIL_BY_ID[id]?.choices.some((c) => c.verb === 'respond'))).toEqual([])
  expect(Object.keys(ALLOWED_BY_ID).length).toBe(ALLOWED.length) // no two by one name: a save knows them by it
})
