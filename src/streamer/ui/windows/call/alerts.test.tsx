// A guest joining and the call ending are stream alerts: they go in the frame's one stack with the donations.
import { describe, expect, it } from 'vitest'
import { ROSTER, VISIT_TEXT } from '../../../content/mail'
import type { GameEvent } from '../../../sim/types'
import { alertFor } from '../../desk/Frame'

describe("the guests' stream alerts", () => {
  // Regression (verify-events-w3c-r1): the call drew its own alert at a fixed height over the frame, and it covered
  // the stack's second alert whenever a guest arrived or left with two donations up. In the one stack, a third alert
  // goes under the others.
  it('come through the frame\'s one alert stack, as the donations do', () => {
    const guest = ROSTER[2].id
    const events: GameEvent[] = [
      { type: 'money/in', kind: 'donations', amount: 5 },
      { type: 'money/in', kind: 'gifts', amount: 50 },
      { type: 'guests/arrive', guest, seconds: 180, credit: 15000 },
      { type: 'guests/leave', guest, answered: 3, missed: 0 },
    ]
    expect(events.map((ev) => alertFor(ev)?.title)).toEqual([
      '$5 donation',
      '$50 in gifts',
      VISIT_TEXT.alertArrive.replace('{name}', guest),
      VISIT_TEXT.alertLeave,
    ])
    expect(alertFor(events[2]!)?.tone).toBe('call')
  })
})
