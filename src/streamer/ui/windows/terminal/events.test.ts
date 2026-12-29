import { expect, it } from 'vitest'
import { fixtureState } from '../../../sim/fixtures'
import { finishedIn, flashOf, onAgentsEvent, refusalOf } from './events'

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
