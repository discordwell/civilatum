// The top bar's advice comes from what holds chat's interest (sim/systems/audience/why.ts), the deals from the mail
// (sim/systems/inbox), and neither sees the other.
import { expect, it } from 'vitest'
import { MAILS } from '../../content/mail'
import type { MailEffect } from '../../content/mail'
import { dispatch, step } from '../../sim/core'
import { fixtureState } from '../../sim/fixtures'
import { interestWhy } from '../../sim/systems/audience/why'
import { deadwatchHands, playDeadwatch } from '../../sim/systems/deadwatch/play'
import { TICK_SEC } from '../../sim/types'
import type { GameState } from '../../sim/types'
import { keyCap } from '../KeyCap'
import { whySaid } from './WhyLine'

const said = (s: GameState): string => {
  const w = interestWhy(s)
  const line = w && whySaid(s, w)
  return line ? [line.words, ...line.keys, line.fix].join(' ') : ''
}

// Regression (deskcheck3): with "No Deadwatch on stream, $5,210 at midnight" at the foot of chat the bar said "Chat
// misses Deadwatch, Alt 3, play it", and doing it lost the deal.
it('the top bar sends nobody to the game a sponsor pays to keep off the stream', () => {
  const effects = MAILS.flatMap((m) => m.choices.flatMap((c) => c.effects.map((e) => ({ def: m.id, e }))))
  const { def, e } = effects.find((x): x is { def: string; e: Extract<MailEffect, { do: 'offAir' }> } => x.e.do === 'offAir')!
  const s = fixtureState('agents')
  Object.assign(s.desk, { air: ['term:1'], focus: 'term:1', faceFills: false })
  const advice = (deals: GameState['inbox']['deals']): string => {
    s.inbox.deals = deals
    return said(s)
  }
  const check = (when: string): void => {
    step(s, TICK_SEC)
    expect(advice([]), `${when}, free`).toContain(keyCap('deadwatch'))
    expect(advice([{ kind: 'offAir', mail: 1, def, pays: e.pays, source: e.source, broken: false }]), `${when}, bound`).not.toContain(keyCap('deadwatch'))
    s.inbox.deals = []
  }
  s.audience.interest = 95 // falling, whatever is on
  s.audience.excitement.level = 1
  check('chat misses it')
  for (const pane of [...s.desk.air]) dispatch(s, { type: 'desk/air', pane, zone: 'off' })
  s.audience.interest = 12
  check('chat is nearly gone')
})

// A beginner put Deadwatch on the stream, went to type two prompts before his first round, and interest ran from 25 to 0 with
// no line in the top bar (streamer-middle, seed 8 day 3, 2026-12-28).
it('the top bar says so when Deadwatch is on the stream and nobody has played it yet', () => {
  const s = fixtureState('agents')
  Object.assign(s.desk, { air: ['deadwatch'], focus: 'term:1', faceFills: false })
  const hands = deadwatchHands('ordinary', 1)
  for (let t = 0; t < 5; t += TICK_SEC) {
    for (const report of playDeadwatch(hands, TICK_SEC, 'away')) dispatch(s, report)
    s.agents.lastKeyAt = s.clock.sec
    step(s, TICK_SEC)
  }
  expect(interestWhy(s)).toMatchObject({ kind: 'idle', source: 'deadwatch' })
})
