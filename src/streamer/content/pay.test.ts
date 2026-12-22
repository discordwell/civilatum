// (user, 2026-12-21) "Yes, Streamr should be paying you!" (before, user, 2026-12-15: "Twitch is the one paying us"):
// every mail that pays the player for streaming comes from the made-up site by name. A sponsor's deal, a fan's gift, a sale and a refund are not pay for streaming, and keep their own senders.
import { describe, expect, it } from 'vitest'
import { SITE_BRAND } from './login'
import { MAILS } from './mail'

const fromSite = (name: string): boolean => name === SITE_BRAND || name.startsWith(`${SITE_BRAND} `)

const paysMoney = (m: (typeof MAILS)[number]): boolean =>
  m.choices.some((c) => c.effects.some((e) => e.do === 'money' && e.amount > 0))

describe('who pays the player', () => {
  it('every payout comes from Streamr by name', () => {
    const payouts = MAILS.filter((m) => m.kind === 'payout')
    expect(payouts.length).toBeGreaterThanOrEqual(5)
    for (const m of payouts) {
      expect(fromSite(m.from.name), m.id).toBe(true)
      expect(m.from.address, m.id).toMatch(/@streamr\.example$/)
    }
  })

  it('money any other sender pays is a sale, a refund, a sponsor or a gift, never a payout', () => {
    for (const m of MAILS.filter(paysMoney).filter((x) => !fromSite(x.from.name)))
      expect(['sale', 'bill', 'sponsor', 'fan'], `${m.id} from ${m.from.name}`).toContain(m.kind)
  })

  it('no mail from Streamr is anything but its pay for streaming and its own notices', () => {
    for (const m of MAILS.filter((x) => /streamr/i.test(x.from.name + x.from.address)))
      expect(['payout', 'notice'], m.id).toContain(m.kind)
  })

  it('no mail names Twitch', () => {
    const read = MAILS.map((m) => ({ ...m, id: '' })) // an id is never on screen, and saves hold it
    expect(JSON.stringify(read)).not.toMatch(/twitch/i)
  })
})
