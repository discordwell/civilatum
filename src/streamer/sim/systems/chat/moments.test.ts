// Chat finds what it says to a moment by a name the system that opens it picks: a name it does not know falls back on any
// good or bad line, and nobody sees that. From the first playtests to 2026-12-28 no bug on the screen was ever named.
import { expect, it } from 'vitest'
import { BUG_CHAT } from '../../../content/chat'
import { dispatch, step } from '../../core'
import { fixtureState } from '../../fixtures'
import { TICK_SEC } from '../../types'

it('a bug that shows on stream is answered in its own words', () => {
  const s = fixtureState('playtest')
  dispatch(s, { type: 'desk/air', pane: 'roblox', zone: 'fill' })
  step(s, TICK_SEC)
  s.chat.echoes = []
  dispatch(s, { type: 'build/moment', moment: { kind: 'gag', t: 1, bug: 'mouseWalks', weight: 4 } })
  const said = s.chat.echoes.map((e) => e.text)
  expect(said.length).toBeGreaterThan(0)
  expect(BUG_CHAT.mouseWalks).toEqual(expect.arrayContaining(said))
})
