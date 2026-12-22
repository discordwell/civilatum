// A person's hands on Deadwatch, careless to pro (hand.ts), are what the season bots play it with. How well each plays is
// a balance number: scripts/balance/deadwatch-aim.ts prints it.
import { describe, expect, it } from 'vitest'
import { HAND_KINDS } from './hand'
import { deadwatchHands, playDeadwatch } from './play'

describe("a person's hands on Deadwatch", () => {
  // (user, 2026-12-14) "if you're just playing on autopilot, people are just going to be so annoyed": and somebody who
  // is playing, however badly, between waves and on the floor included, is never told he is not.
  it.each(HAND_KINDS)('the %s hand is never called idle or autopilot, in 40 matches of a day each', (kind) => {
    for (let seed = 1; seed <= 40; seed++) {
      const reports = playDeadwatch(deadwatchHands(kind, seed), 360).flatMap((a) => (a.type === 'deadwatch/report' ? [a.report] : []))
      const wrong = reports.filter((r) => r.status.kind !== 'active').map((r) => `${r.at.toFixed(0)} s ${JSON.stringify(r.status)}`)
      expect(wrong, `seed ${seed}`).toEqual([])
    }
  }, 120_000)
})
