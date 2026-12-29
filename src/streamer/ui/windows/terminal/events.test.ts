import { expect, it } from 'vitest'
import { fixtureState } from '../../../sim/fixtures'
import { dispatch, step } from '../../../sim/core'
import { finishedIn, flashOf, onAgentsEvent, refusalOf } from './events'
import { terminalKey } from './view'

// Regression (a stranger, 2026-12-29): the merge conflict of day 5, 9:23 PM, stood on Claude's card word for word on days 6 and 7 at the same minute.
it('what flashed over a terminal does not come back when the clock passes that second on another day', () => {
  const s = fixtureState('agents')
  const { id: term, job } = s.agents.terminals[0]!
  const said = (): boolean[] => [flashOf(s, term) !== null, refusalOf(s, term) !== null]
  onAgentsEvent({ type: 'agents/moment', kind: 'pause', term, text: '' } as never, s)
  onAgentsEvent({ type: 'agents/refused', term, why: 'no' } as never, s)
  expect(said()).toEqual([true, true])
  s.clock.day++
  expect(said()).toEqual([false, false])
  expect(job && finishedIn(s, term)).toBeFalsy()
})

// Regression (a newcomer, 2026-12-29): "Allow?" stood there from 10:47 PM, and the next day neither 1 nor a click on Yes did anything until 10:44 PM.
it('a question left open at midnight is answered the next day, with 1 or with the Enter its dark button promises', () => {
  for (const key of ['1', 'Enter']) {
    const s = fixtureState('agents')
    const t = s.agents.terminals[0]!
    s.clock.sec = 350
    t.job!.pass.ask = { at: t.job!.done, command: 'Fall off once, slowly', risky: false, state: 'asking', waited: 0, third: true, since: 350 }
    dispatch(s, { type: 'clock/endStream' })
    dispatch(s, { type: 'clock/nextDay' })
    dispatch(s, { type: 'clock/goLive' })
    for (let i = 0; i < 10; i++) step(s)
    expect(t.job!.pass.ask.state).toBe('asking')
    t.prompt.at = 0
    terminalKey({ key, code: key } as never, s, t.id, 'type' as never)?.forEach((a) => dispatch(s, a))
    expect(t.job!.pass.ask.state, key).toBe('allowed')
  }
})
