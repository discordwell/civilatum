// (user, 2026-12-15) "Twitch is the one paying us": every mail that pays the player for streaming comes from Twitch by
// name. A sponsor's deal, a fan's gift, a sale and a refund are not pay for streaming, and keep their own senders.
import { describe, expect, it } from 'vitest'
import { MAILS } from './mail'

const paysMoney = (m: (typeof MAILS)[number]): boolean =>
  m.choices.some((c) => c.effects.some((e) => e.do === 'money' && e.amount > 0))

describe('who pays the player', () => {
  it('every payout comes from Twitch by name', () => {
    const payouts = MAILS.filter((m) => m.kind === 'payout')
    expect(payouts.length).toBeGreaterThanOrEqual(5)
    for (const m of payouts) {
      expect(m.from.name, m.id).toMatch(/^Twitch\b/)
      expect(m.from.address, m.id).toMatch(/@twitch\.example$/)
    }
  })

  it('money any other sender pays is a sale, a refund, a sponsor or a gift, never a payout', () => {
    for (const m of MAILS.filter(paysMoney).filter((x) => !/^Twitch\b/.test(x.from.name)))
      expect(['sale', 'bill', 'sponsor', 'fan'], `${m.id} from ${m.from.name}`).toContain(m.kind)
  })

  it('no mail from Twitch is anything but its pay for streaming and its own notices', () => {
    for (const m of MAILS.filter((x) => /twitch/i.test(x.from.name + x.from.address)))
      expect(['payout', 'notice'], m.id).toContain(m.kind)
  })
})
