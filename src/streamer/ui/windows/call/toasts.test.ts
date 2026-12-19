// (user, 2026-12-15) "Twitch is the one paying us": a toast that calls money a payout names Twitch under it.
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MAILS } from '../../../content/mail'
import { createGame, dispatch, drainOutbox } from '../../../sim/core'
import { deliver } from '../../../sim/systems/inbox'
import type { GameState } from '../../../sim/types'
import { useToasts } from '../../toasts'
import { mailToast, raiseMailToast } from './toasts'

/** The toast of `def` arriving now, delivered as the sim delivers mail. */
function arriving(s: GameState, def: string) {
  deliver(s, def, s.clock.sec)
  const ev = s.pending.find((e) => e.type === 'inbox/arrived')!
  s.pending.length = 0
  return mailToast(ev, s)!
}

// Regression (play-first10): a keys player never opened the inbox, and first learned mail is due today from the day's
// summary ("10 emails went unanswered"): the toasts said neither the key nor the deadline.
describe("a new mail's toast", () => {
  it('names the key that opens the inbox, and for mail with money in it, that it is due tonight', () => {
    const s = createGame(3)
    dispatch(s, { type: 'clock/goLive' })
    for (const def of ['twitch-payout', 'juicer-energy', 'claude-refund']) {
      const t = arriving(s, def)
      expect(t.detail, def).toMatch(/ · due\u00a0tonight · Alt\u00a09\u00a0opens\u00a0it$/)
    }
    // verify-hands-w3h-r1: the key's phrase broke between "Alt" and "9": it wraps whole.
    expect(arriving(s, 'fan-morse').detail).toMatch(/ · Alt\u00a09\u00a0opens\u00a0it$/)
    expect(arriving(s, 'fan-morse').detail).not.toContain('due')
    dispatch(s, { type: 'desk/focus', pane: 'inbox' })
    expect(arriving(s, 'claude-refund').detail).not.toMatch(/Alt\s9/)
  })
})

describe("a money mail's toast", () => {
  // Regression (verify-polish-w3e-r2): merch sold toasted "Payout: $7,500. Claim it." over "Merch Desk".
  it('says Payout only for Twitch, and Sale for what was sold', () => {
    const s = createGame(3)
    dispatch(s, { type: 'clock/goLive' })
    drainOutbox(s)
    const money = MAILS.filter((m) => (m.kind === 'payout' || m.kind === 'sale') && m.amount)
    expect(money.map((m) => m.kind)).toContain('sale')
    for (const m of money) {
      const t = mailToast({ type: 'inbox/arrived', id: 1, def: m.id, kind: m.kind, amount: m.amount }, s)!
      expect(t.detail!.split(' · ')[0], m.id).toBe(m.from.name)
      if (/^Payout\b/.test(t.title)) expect(m.from.name, m.id).toMatch(/^Twitch\b/)
      else expect(t.title, m.id).toMatch(/^Sale: \$[\d,]+\. Claim it\.$/)
    }
  })
})

// Regression (hands-open-defects): Alt+9 opens the newest waiting mail, and an older mail's toast went on saying "Alt 9
// opens it" of a mail Alt+9 no longer opened, after a newer mail came and after the inbox took the keys.
describe("an older mail's toast", () => {
  /** The toasts showing now, as the column draws them. */
  const showing = (): { title: string; detail?: string }[] => {
    let seen: readonly { title: string; detail?: string }[] = []
    const Probe = (): null => {
      seen = useToasts()
      return null
    }
    renderToStaticMarkup(createElement(Probe))
    return [...seen]
  }
  /** Deliver `def` now and raise its toast as the call layer does. */
  const toastOf = (s: GameState, def: string): void => {
    deliver(s, def, s.clock.sec)
    const ev = s.pending.find((e) => e.type === 'inbox/arrived')!
    s.pending.length = 0
    raiseMailToast(ev, s)
  }
  const KEY = /Alt\u00a09\u00a0opens\u00a0it/

  it('drops "Alt 9 opens it" once a newer mail has it, and once the inbox has the keys', () => {
    const s = createGame(3)
    dispatch(s, { type: 'clock/goLive' })
    toastOf(s, 'twitch-payout')
    expect(showing().at(-1)!.detail).toMatch(KEY)
    toastOf(s, 'fan-grandma')
    const [older, newer] = showing().slice(-2)
    expect(older!.title).toMatch(/^Payout/)
    expect(older!.detail).not.toMatch(KEY)
    expect(older!.detail).toMatch(/^Twitch Payouts · due\u00a0tonight$/)
    expect(newer!.detail).toMatch(KEY)
    dispatch(s, { type: 'desk/focus', pane: 'inbox' })
    raiseMailToast({ type: 'stream/deadAir' }, s)
    expect(showing().at(-1)!.detail).toBe('Grandma Ruth: Are the computer men paid')
  })
})
