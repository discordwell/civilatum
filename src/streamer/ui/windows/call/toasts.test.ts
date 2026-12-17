// (user, 2026-12-15) "Twitch is the one paying us": a toast that calls money a payout names Twitch under it.
import { describe, expect, it } from 'vitest'
import { MAILS } from '../../../content/mail'
import { createGame, dispatch, drainOutbox } from '../../../sim/core'
import { mailToast } from './toasts'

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
      expect(t.detail, m.id).toBe(m.from.name)
      if (/^Payout\b/.test(t.title)) expect(m.from.name, m.id).toMatch(/^Twitch\b/)
      else expect(t.title, m.id).toMatch(/^Sale: \$[\d,]+\. Claim it\.$/)
    }
  })
})
