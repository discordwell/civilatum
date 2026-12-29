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

/** What wants other keys than the game's now. */
const wants = (s: GameState): string[] => [
  ...(s.chat.rainbow ? [`name ${s.chat.rainbow.id}`] : []),
  ...s.agents.terminals.flatMap(({ id, job }) => [
    ...(showingTurn(job) ? [`turn ${id}`] : []),
    ...(job?.pass.ask?.state === 'asking' ? [`allow ${id}`] : []),
  ]),
]

/** So many seconds of the match; returns when each new thing came that wants other keys. */
function fight(s: GameState, phase: DeadwatchReport['phase'], sec: number): Map<string, number> {
  const were = wants(s)
  const came = new Map<string, number>()
  for (let i = 0; i < sec / TICK_SEC; i++) {
    if (i % 10 === 0) dispatch(s, { type: 'deadwatch/report', report: report(phase) })
    s.audience.interest = 60
    step(s, TICK_SEC)
    for (const x of wants(s)) if (!were.includes(x) && !came.has(x)) came.set(x, s.clock.sec)
  }
  return came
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
  const [turned, other] = [...s.agents.terminals].sort((a, b) => Number(!a.job) - Number(!b.job))
  other!.job ??= structuredClone(turned!.job) // two at work, whatever the fixture has
  turned!.job!.pass.turn = { id: 'packing-inventory', at: 0, state: 'showing', left: 4 }
  other!.job!.pass = { ...other!.job!.pass, to: 1e3, turn: { id: '', at: 0, state: 'coming', left: 0 }, ask: null }
  other!.job!.sec = 1e3

  expect([...fight(s, 'play', 30).keys()]).toEqual([])
  expect(s.chat.ask).toBe(ask)
  expect(s.chat.rainbow?.name).toBe(name)
  expect(showingTurn(turned!.job)?.left).toBeGreaterThan(3)

  dispatch(s, { type: 'stream/callout' })
  expect(s.chat.ask).toBeNull()
  expect(s.senses.say.airUntil).toBeGreaterThan(s.clock.sec)

  const came = fight(s, 'over', 14)
  expect(s.chat.rainbow?.name).not.toBe(name)
  expect(showingTurn(turned!.job)?.id).not.toBe('packing-inventory') // the next one may be up by now
  expect([...came.keys()]).toContain(`turn ${other!.id}`)
  const at = [...came.values()]
  for (let i = 1; i < at.length; i++) expect(at[i]! - at[i - 1]!).toBeGreaterThan(2.9)
})

// Regression (two strangers, 2026-12-29): "my best game, it has a dog" left the question open, for none of its words was one that the asker waited for.
it('a line he typed answers the question before his eyes, whatever is in it; words from a microphone only by what they say', () => {
  const answers = (typed: boolean, after: number): boolean => {
    const s = fixtureState('agents')
    const ask = openAsk(s, { ...QUESTIONS.deadwatch[0]!, keys: 'zebra' })
    ask.at = s.clock.sec - after
    ask.until = s.clock.sec + 30
    dispatch(s, { type: 'stream/heard', words: ['my', 'aunt', 'has', 'a', 'boat'], final: true, ...(typed && { typed }) })
    return s.chat.ask !== ask
  }
  expect(answers(true, 5)).toBe(true)
  expect(answers(true, 0.5), 'he was writing before it came').toBe(false)
  expect(answers(false, 5)).toBe(false)
})
