// The build says in a moment's `about`, in free text, which bug is on the screen, and chat looks its lines up by it. A kind
// of moment without lines does not compile (moments.ts); a bug's id that no longer arrives would go unseen, as it did from
// the first playtests to 2026-12-28: no bug was ever named.
import { expect, it } from 'vitest'
import { BUG_CHAT } from '../../../content/chat'
import { dispatch, step } from '../../core'
import { fixtureState } from '../../fixtures'
import { TICK_SEC } from '../../types'

it('a bug that shows on stream is answered in its own words', () => {
  const s = fixtureState('playtest')
  dispatch(s, { type: 'desk/air', pane: 'roblox', zone: 'fill' })
  step(s, TICK_SEC)
  s.build.run.bugs = 2 // before that chat also says what a bug is
  s.chat.echoes = []
  dispatch(s, { type: 'build/moment', moment: { kind: 'gag', t: 1, bug: 'mouseWalks', weight: 4 } })
  const said = s.chat.echoes.map((e) => e.text)
  expect(said.length).toBeGreaterThan(0)
  expect(BUG_CHAT.mouseWalks).toEqual(expect.arrayContaining(said))
})
