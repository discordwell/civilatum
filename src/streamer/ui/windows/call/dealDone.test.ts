// Regression (play3): an ad read was paid and the frame's edge went back to how it was, nothing visible changed.
import { describe, expect, it } from 'vitest'
import { MAIL_BY_ID } from '../../../content/mail'
import { createGame, dispatch, step } from '../../../sim/core'
import { deliver } from '../../../sim/systems/inbox'
import { TICK_SEC } from '../../../sim/types'
import { fmtMoney } from '../../format'
import { sayKey, sayLine } from '../../say'
import { act, loadState, refresh } from '../../store'
import { startAdRead } from '../inbox/DealLine'
import { edgeTagsShown } from './CallLayer'
import { DONE_SEC, dealDone } from './dealDone'

describe("a deal paid, on the frame's edge", () => {
  it('says who paid what for a few seconds, the edge kept clear meanwhile', () => {
    const s = createGame(1)
    dispatch(s, { type: 'stream/senses', mic: 'off', camera: false })
    dispatch(s, { type: 'clock/goLive' })
    deliver(s, 'juicer-energy', s.clock.sec)
    const m = s.inbox.mail.at(-1)!
    dispatch(s, { type: 'inbox/open', id: m.id })
    dispatch(s, { type: 'inbox/type', keys: 30 })
    dispatch(s, { type: 'inbox/choose', id: m.id, choice: MAIL_BY_ID['juicer-energy']!.choices.findIndex((c) => c.verb === 'respond') })
    loadState(s)
    startAdRead()
    for (const key of [...sayLine(s).text, 'Enter']) for (const a of sayKey(key, s) ?? []) act(a)
    for (let t = 0; t < 8 / TICK_SEC && s.inbox.deals.length > 0; t++) {
      step(s, TICK_SEC)
      refresh()
    }
    expect(s.inbox.deals).toEqual([])
    const said = dealDone(s)
    expect(said?.text).toBe(`JUICER Energy paid ${fmtMoney(m.vars.pay!)}`)
    expect(edgeTagsShown(s)).toBe(true)
    step(s, DONE_SEC + 1)
    expect(dealDone(s)).toBeNull()
    expect(edgeTagsShown(s)).toBe(s.guests.meter >= 25)
  })
})
