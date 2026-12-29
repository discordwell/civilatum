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
import { trustAgain } from './jobs'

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

/** Day 4 at the desk with one Claude, his job half a second from its end. */
function lastTouch(trusts: boolean): { s: GameState; t: GameState['agents']['terminals'][number] } {
  const s = createGame(9)
  dispatch(s, { type: 'clock/skipTutorial' })
  buildTo(s, TIERS[PIVOT]!.points)
  s.agents.everSent = true
  s.clock.day = 4
  dispatch(s, { type: 'clock/goLive' })
  s.money.balance = 1e6
  const t = s.agents.terminals[0]!
  dispatch(s, { type: 'agents/mash', term: t.id, keys: 400 })
  dispatch(s, { type: 'agents/send', term: t.id })
  if (trusts) t.trust = { at: s.clock.sec, next: 1e3 }
  Object.assign(t.job!.pass, { ask: null, turn: null })
  t.job!.sec = t.job!.pass.to
  t.job!.done = t.job!.sec - 0.5
  dispatch(s, { type: 'desk/focus', pane: 'deadwatch' })
  return { s, t }
}
const run = (s: GameState, sec: number): void => {
  for (let i = 0; i < sec * 10; i++) step(s)
}

// The check of 2026-12-29: three Claudes slept through two hours of the stream while he drove, two of them with permission.
it('with his job done he goes on by himself while your hands are in a game, and one without permission lies down', () => {
  const [free, other] = [lastTouch(true), lastTouch(false)]
  for (const { s } of [free, other]) run(s, 6)
  expect(free.t.job?.own).toBe(true)
  expect(other.t.job).toBe(null)
  // Not with money you have no more: nobody comes back to a job on hold.
  const poor = lastTouch(true)
  poor.s.money.balance = 5_000
  run(poor.s, 6)
  expect(poor.t.job).toBe(null)
})

it('what you type takes the place of what he gave himself, and interrupts nothing', () => {
  const { s, t } = lastTouch(true)
  run(s, 20)
  const [his, points] = [t.job!, s.build.points]
  dispatch(s, { type: 'agents/mash', term: t.id, keys: 400 })
  dispatch(s, { type: 'agents/send', term: t.id })
  expect(t.job).not.toBe(his)
  expect(t.job).toMatchObject({ done: 0, reread: 0 })
  expect(t.job!.own).toBeUndefined()
  expect(t.job!.power).toBeGreaterThan(his.power)
  expect(s.build.points, 'what he had made stays').toBeGreaterThan(points)
  expect(s.agents.today.slams).toBe(0)
})

// Regression (the check of 2026-12-29): he said "Thank you. Taking off the seat belt." and stood there with his question for two hours of the stream.
it('"Same again today" is an answer to the question he has asked while you read his letter', () => {
  const { s, t } = lastTouch(false)
  s.clock.day = 5
  t.trustedOn = 4
  const ask = { at: t.job!.done, command: 'Delete the baseplate (unused?)', risky: false, state: 'asking' as const, waited: 0, third: true }
  t.job!.pass.ask = ask
  run(s, 2)
  expect(ask.state).toBe('asking')
  trustAgain(s)
  const { done } = t.job!
  run(s, 0.4)
  expect(t.job!.pass.ask?.state).toBe('allowed')
  expect(t.job!.done).toBeGreaterThan(done)
})

// Regression (a stranger, 2026-12-29): "All three agents asleep the whole time. I feel punished for playing my own game."
it('what you type while he works is next, whoever has permission or not; one more on top throws him off', () => {
  const { s, t } = lastTouch(false)
  const typed = (): void => {
    dispatch(s, { type: 'agents/mash', term: t.id, keys: 400 })
    dispatch(s, { type: 'agents/send', term: t.id })
  }
  const now = t.job!
  typed()
  expect(t.job).toBe(now)
  expect(t.next?.text.length).toBeGreaterThan(10)
  expect([now.reread, s.agents.today.slams]).toEqual([0, 0])
  typed()
  expect(s.agents.today.slams).toBe(1)
  for (let i = 0; i < 400 && t.job === now; i++) run(s, 1)
  run(s, 5)
  expect(t.job).not.toBe(null)
  expect(t.job).not.toBe(now)
  expect(t.next).toBe(null)
})

it('every letter he answers for you is one that can come, and waits for an answer', () => {
  const mails = ALLOWED.flatMap(({ does }) => (does?.do === 'letter' && does.mail ? [does.mail] : []))
  expect(mails.filter((id) => !MAIL_BY_ID[id]?.choices.some((c) => c.verb === 'respond'))).toEqual([])
  expect(Object.keys(ALLOWED_BY_ID).length).toBe(ALLOWED.length) // no two by one name: a save knows them by it
})
