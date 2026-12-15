// What a deal's tag on the frame's edge tells the player: whose deal it is, and for a read that must smile, the smile.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MAIL_BY_ID } from '../../../content/mail'
import { createGame, dispatch, step } from '../../../sim/core'
import { deliver } from '../../../sim/systems/inbox'
import type { GameState } from '../../../sim/types'
import { TICK_SEC } from '../../../sim/types'
import { DealLine } from './DealLine'

/** Live, a sponsor's mail taken: its deal is on. */
function dealOn(def: string): GameState {
  const s = createGame(1)
  dispatch(s, { type: 'stream/senses', mic: 'level', camera: false })
  dispatch(s, { type: 'clock/goLive' })
  deliver(s, def, s.clock.sec)
  const m = s.inbox.mail.at(-1)!
  dispatch(s, { type: 'inbox/open', id: m.id })
  dispatch(s, { type: 'inbox/type', keys: 30 })
  const choice = MAIL_BY_ID[def]!.choices.findIndex((c) => c.verb !== 'archive')
  dispatch(s, { type: 'inbox/choose', id: m.id, choice })
  return s
}

const tag = (s: GameState): string =>
  renderToStaticMarkup(<DealLine s={s} deal={s.inbox.deals[0]!} compact />).replace(/<[^>]+>/g, ' ')

describe("a deal's tag", () => {
  // Regression (verify-mail-w2-r1): the overlay deal's tag read "A terminal 100% of 50% · 4/45 s · $6,000".
  it.each(['keykrush', 'throne-seat', 'gridfall-exclusive', 'juicer-energy'])('names its sponsor: %s', (def) => {
    expect(tag(dealOn(def))).toContain(MAIL_BY_ID[def]!.from.name)
  })

  it('says a read must smile before the click, and while it is read, whether the face smiles now', () => {
    const s = dealOn('flexframe')
    expect(tag(s)).toContain('Read it smiling')
    dispatch(s, { type: 'inbox/adRead' })
    step(s, TICK_SEC)
    expect(tag(s)).toContain('Press = to grin, then talk')
    dispatch(s, { type: 'stream/emote', expr: 'happy' })
    step(s, TICK_SEC)
    expect(tag(s)).toContain('Smiling')
  })
})
