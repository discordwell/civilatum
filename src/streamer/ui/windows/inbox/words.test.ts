// Mail that may come to any player says nothing that player may not have done (play-w3f: a Billing mail thanked a
// player who never turned fast mode on for turning it on "A lot", and refunded a swarm to one who owned no Swarm).
import { describe, expect, it } from 'vitest'
import { MAILS } from '../../../content/mail'

/** Words that say the player used fast mode or a swarm. */
const CLAIMS = /turned it on|fast mode (charge|receipt)|swarm was billed|swarm less|your swarms|you kept saying/i

describe('mail that may come to anyone', () => {
  it('claims no fast mode and no swarm the player may never have used', () => {
    const anyone = MAILS.filter((d) => d.trigger === undefined && d.kind !== 'scam' && d.kind !== 'fan')
    for (const d of anyone) expect(`${d.subject} ${d.body}`, d.id).not.toMatch(CLAIMS)
  })
})
