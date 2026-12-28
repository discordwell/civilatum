// The shooter's report says when a wave is on, and chat, the terminals, the guests and the mail each keep clocks of their
// own by it. Until 2026-12-28 they all ran on: "When I am shooting, five things want me at once and each is three keys away."
import { expect, it } from 'vitest'
import { QUESTIONS } from '../../../content/asks'
import { RAINBOW_VIEWERS } from '../../../content/chat'
import type { DeadwatchReport } from '../../../deadwatch/report'
import { dispatch, step } from '../../core'
import { fixtureState } from '../../fixtures'
import { TICK_SEC } from '../../types'
import type { GameState } from '../../types'
import { showingTurn } from '../agents/jobs'
import { openAsk } from '.'

/** What the match reports once a second, as far as the clocks read it. */
const report = (phase: DeadwatchReport['phase']): DeadwatchReport =>
  ({ status: { kind: 'active' }, perf: 0.5, phase, focused: true, moments: [], window: { shots: 1 }, kills: 0, hits: 1, damageTaken: 0, headshots: 0, deaths: 0, streak: 0, idleSec: 0, backSec: 9 }) as unknown as DeadwatchReport

function fight(s: GameState, phase: DeadwatchReport['phase'], sec: number): void {
  for (let i = 0; i < sec / TICK_SEC; i++) {
    if (i % 10 === 0) dispatch(s, { type: 'deadwatch/report', report: report(phase) })
    s.audience.interest = 60
    step(s, TICK_SEC)
  }
}

it('nothing runs out while a wave has both hands, and what waited comes one at a time after it', () => {
  const s = fixtureState('agents')
  dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
  fight(s, 'intro', 1)
  const now = s.clock.sec
  const { name, say, id } = RAINBOW_VIEWERS[0]!
  s.chat.rainbow = { id: s.nextId++, viewer: id, name, say, text: '', at: now, until: now + 5, talk: 0 }
  const ask = openAsk(s, QUESTIONS.deadwatch[0]!)
  ask.until = now + 5
  const [turned, other] = s.agents.terminals.filter((t) => t.job)
  turned!.job!.pass.turn = { id: 'packing-inventory', at: 0, state: 'showing', left: 4 }
  other!.job!.pass.turn = { id: '', at: 0, state: 'coming', left: 0 }

  fight(s, 'play', 30)
  expect(s.chat.ask).toBe(ask)
  expect(s.chat.rainbow?.name).toBe(name)
  expect(showingTurn(turned!.job)?.left).toBeGreaterThan(3)
  expect(showingTurn(other!.job)).toBeNull()

  dispatch(s, { type: 'stream/callout' })
  expect(s.chat.ask).toBeNull()
  expect(s.senses.say.airUntil).toBeGreaterThan(s.clock.sec)

  fight(s, 'over', 1)
  expect(showingTurn(other!.job)).not.toBeNull()
  fight(s, 'over', 12)
  expect(s.chat.rainbow?.name).not.toBe(name)
  expect(showingTurn(turned!.job)).toBeNull()
})
