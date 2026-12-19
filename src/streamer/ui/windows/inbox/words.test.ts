// Mail that may come to any player says nothing that player may not have done (play-w3f: a Billing mail thanked a
// player who never turned fast mode on for turning it on "A lot", and refunded a swarm to one who owned no Swarm).
import { describe, expect, it } from 'vitest'
import { MAILS } from '../../../content/mail'
import { createGame } from '../../../sim/core'
import { AUDIENCE } from '../../../sim/systems/audience'
import { deliver } from '../../../sim/systems/inbox'
import { fill } from './mailText'

/** Words that say the player used fast mode or a swarm. */
const CLAIMS = /turned it on|fast mode (charge|receipt)|swarm was billed|swarm less|your swarms|you kept saying/i

describe('mail that may come to anyone', () => {
  it('claims no fast mode and no swarm the player may never have used', () => {
    const anyone = MAILS.filter((d) => d.trigger === undefined && d.kind !== 'scam' && d.kind !== 'fan')
    for (const d of anyone) expect(`${d.subject} ${d.body}`, d.id).not.toMatch(CLAIMS)
  })
})

// The run has no last day (user, 2026-12-19: "let's not have a time limit or fail state"), so mail comes on day 45 and
// day 120 too. Filled then, at a small channel and a big one, every mail reads as a whole: no placeholder left, no
// number gone wrong, no other day named, and no word of a season, a last day or a lost run.
describe('mail on a late day', () => {
  it.each([45, 120])('reads right on day %i', (day) => {
    for (const fans of [AUDIENCE.fanFloor, AUDIENCE.fanCap]) {
      const s = createGame(7)
      s.clock.day = day
      s.audience.fans = fans
      s.money.yesterday = { ...s.money.today, spent: { ...s.money.today.spent, tokens: 1234 } }
      for (const d of MAILS) {
        deliver(s, d.id, -1)
        const m = s.inbox.mail.at(-1)!
        if (d.amount !== undefined) expect(m.vars.pay, d.id).toBeGreaterThan(0)
        const words = [d.subject, d.body, ...d.choices.flatMap((c) => [c.does, c.reply ?? ''])].map((t) => fill(t, m))
        for (const w of words) {
          expect(w, d.id).not.toMatch(/\{\w+\}|NaN|undefined|Infinity|\$-/)
          for (const [, n] of w.matchAll(/\bday (\d+)/gi)) expect(Number(n), `${d.id}: ${w}`).toBe(day)
          expect(w, d.id).not.toMatch(/season|last day|lose the run|lost the run|game over/i)
        }
      }
    }
  })
})
