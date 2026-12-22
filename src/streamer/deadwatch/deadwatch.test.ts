// The audience pays Deadwatch by what its report calls the play, and the report reads the engine's cover and pauses.
import { expect, it } from 'vitest'
import { deadwatchHands, playDeadwatch } from '../sim/systems/deadwatch/play'
import type { DeadwatchPlayer, HandsAt } from '../sim/systems/deadwatch/play'

/** How many of two minutes of reports call the play each thing, a report a second. */
function reads(player: DeadwatchPlayer, at: HandsAt = 'play'): Record<string, number> {
  const hands = deadwatchHands(player, 4)
  const n: Record<string, number> = { active: 0, idle: 0, autopilot: 0 }
  for (let i = 0; i < 1200; i++)
    for (const a of playDeadwatch(hands, 0.1, at)) if (a.type === 'deadwatch/report') n[a.report.status.kind]!++
  return n
}

it("a person's play reads as play to the audience, good aim or bad, and a match left alone reads as idle", () => {
  for (const hand of ['careless', 'ordinary', 'good'] as const) expect(reads(hand).active, hand).toBeGreaterThan(80)
  expect(reads('ordinary', 'still').active).toBeLessThan(40)
  expect(reads('ordinary', 'away').active).toBeLessThan(40)
})
