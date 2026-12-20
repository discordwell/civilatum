// Mail that keeps its word against the keys and the clock (play3): a guest's invite is not lost to one Backspace and the
// screen says when it is turned down; a timed deal the day cannot hold says so before Accept; no "within N s" promises
// more than the stream has left; new mail does not move the row under the arrows.
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { MAILS } from '../../../content/mail'
import { MAIL_TEXT } from '../../../content/screens'
import { CLOCK } from '../../../sim/systems/clock'
import { createGame, dispatch } from '../../../sim/core'
import { deliver } from '../../../sim/systems/inbox'
import type { Mail } from '../../../sim/systems/inbox/types'
import type { GameState } from '../../../sim/types'
import { loadState } from '../../store'
import { toastFor } from '../../toasts'
import InboxBody, { inboxKey } from './body'
import { ASK_SEC, clearDecline } from './decline'
import { dealLeft } from './DealLine'
import { archiveChoice } from './mailText'
import { steadyList } from './open'

function opened(def: string, sec = 30): GameState {
  const s = createGame(2)
  dispatch(s, { type: 'clock/goLive' })
  s.clock.sec = sec
  deliver(s, def, s.clock.sec)
  dispatch(s, { type: 'inbox/open', id: s.inbox.mail.at(-1)!.id })
  return s
}

const draw = (): string =>
  renderToStaticMarkup(<InboxBody pane="inbox" cells={{ w: 8, h: 6 }} onAir={false} focused />).replace(/&#x27;/g, "'")
const backspace = { code: 'Backspace', key: 'Backspace' }

afterEach(() => clearDecline())

describe("a guest's invite and Backspace", () => {
  const invite = MAILS.find((d) => d.kind === 'invite')!

  it('asks on the first Backspace, says Not now on the second, and the toast says who was turned down', () => {
    const s = opened(invite.id)
    const m = s.inbox.mail.at(-1)!
    const taken: number[] = []
    const go = { openAt: () => {}, take: (c: number) => void taken.push(c) }
    loadState(s)
    expect(inboxKey(backspace, s, [m], go)).toBe(true)
    expect(taken).toEqual([])
    expect(draw()).toContain(MAIL_TEXT.declineAsk.replace('{name}', invite.from.name))
    expect(inboxKey(backspace, s, [m], go)).toBe(true)
    expect(taken).toEqual([archiveChoice(invite)])
    const t = toastFor({ type: 'inbox/chose', id: m.id, def: invite.id, choice: archiveChoice(invite) }, s)
    expect(t?.title).toBe(`You said Not now to ${invite.from.name}`)
    expect(t?.detail).toBe(invite.choices[archiveChoice(invite)]!.does)
  })

  it('asks again once the question has stood its seconds', () => {
    const s = opened(invite.id)
    const m = s.inbox.mail.at(-1)!
    const taken: number[] = []
    const go = { openAt: () => {}, take: (c: number) => void taken.push(c) }
    inboxKey(backspace, s, [m], go)
    s.clock.sec += ASK_SEC + 1
    inboxKey(backspace, s, [m], go)
    expect(taken).toEqual([])
  })

  it('archives other mail on one Backspace, with no toast', () => {
    const noise = MAILS.find((d) => d.kind !== 'invite' && archiveChoice(d) >= 0 && d.choices[0]!.verb === 'archive')!
    const s = opened(noise.id)
    const m = s.inbox.mail.at(-1)!
    const taken: number[] = []
    inboxKey(backspace, s, [m], { openAt: () => {}, take: (c) => void taken.push(c) })
    expect(taken).toEqual([archiveChoice(noise)])
    expect(toastFor({ type: 'inbox/chose', id: m.id, def: noise.id, choice: archiveChoice(noise) }, s)).toBeNull()
  })
})

describe("a sponsor's clock against the day", () => {
  const timed = MAILS.find((d) => d.kind === 'sponsor' && d.choices.some((c) => c.effects.some((e) => e.do === 'onAir')))!
  const ad = MAILS.find((d) => d.kind === 'sponsor' && /within 90 s/.test(d.choices[0]!.does))!

  it('a timed deal the day cannot hold says so before Accept', () => {
    const need = Math.max(...timed.choices.flatMap((c) => c.effects.flatMap((e) => (e.do === 'onAir' ? [e.seconds] : []))))
    const s = opened(timed.id, CLOCK.liveSec - (need - 15))
    loadState(s)
    const html = draw()
    expect(html).toContain('data-day-short')
    expect(html).toContain('Needs 1:00 on stream; 0:45 left today.')
    // verify-desk-w3k-r1: the fine print under that warning still said "Within 2 minutes".
    expect(html).not.toMatch(/Within \d+ minutes/)
    expect(html).toContain('Within 45 s, when the stream ends, keep')
    expect(html.indexOf('data-day-short')).toBeLessThan(html.indexOf('sm-mail-btn'))
    const early = opened(timed.id, 30)
    loadState(early)
    expect(draw()).not.toContain('data-day-short')
    expect(draw()).toMatch(/Within \d+ minutes, keep/)
  })

  it('an ad read never promises more than the day has left, in the mail or on its tag', () => {
    const s = opened(ad.id, CLOCK.liveSec - 40)
    loadState(s)
    const html = draw()
    expect(html).not.toContain('within 90 s')
    expect(html).toContain('within 40 s, when the stream ends')
    const choice = ad.choices.findIndex((c) => c.effects.some((e) => e.do === 'adRead'))
    dispatch(s, { type: 'inbox/type', keys: 99 })
    dispatch(s, { type: 'inbox/choose', id: s.inbox.mail.at(-1)!.id, choice })
    const deal = s.inbox.deals.find((d) => d.kind === 'adRead')!
    expect(deal.due - s.clock.sec).toBe(90)
    expect(dealLeft(s, deal)).toBe(40)
    const early = opened(ad.id, 30)
    loadState(early)
    expect(draw()).toContain('within 90 s')
  })
})

describe('new mail and the arrows', () => {
  const m = (id: number): Mail => ({ id }) as Mail
  it('waits above the list while the arrows move through it, and joins it otherwise', () => {
    const first = steadyList([m(3), m(2), m(1)], null, true, 2)
    expect(first.list.map((x) => x.id)).toEqual([3, 2, 1])
    // Mail 4 comes while mail 2 is open under the arrows: the rows stay, and one waits above.
    const next = steadyList([m(4), m(3), m(2), m(1)], first.seen, true, 2)
    expect(next.list.map((x) => x.id)).toEqual([3, 2, 1])
    expect(next.held).toBe(1)
    // The inbox without the keys, or the new mail opened (its toast's key): the whole list.
    expect(steadyList([m(4), m(3), m(2), m(1)], next.seen, false, 2).held).toBe(0)
    expect(steadyList([m(4), m(3), m(2), m(1)], next.seen, true, 4).held).toBe(0)
  })
})
