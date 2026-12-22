// HR's meeting of the day as the calendars have it: the brief's day view and Conferral's strip on the work laptop. It is
// none of the sim's meetings: it does not ring, and nobody can skip it.
import { HR, HR_MEETING } from '../../content/hr'
import { hrCall, reviewAt } from '../../sim/systems/job'
import { DAY_START_MIN } from '../../sim/types'
import type { GameState, Meeting } from '../../sim/types'

export const HR_ID = 'hr'
const LASTS_MIN = 30

const slot = (about: keyof typeof HR_MEETING, startMin: number, state: Meeting['state']): Meeting => ({
  id: HR_ID, contentId: HR_ID, title: HR_MEETING[about], organizer: HR.name, startMin, endMin: startMin + LASTS_MIN,
  state, ringLeft: 0, callout: null, calloutsLeft: 0, pendingCallouts: [], nextCalloutIn: 0, silent: false,
})

/** She waits for you now, first thing on the brief; or her second meeting is later today, at its minute. */
export function hrMeeting(s: GameState): Meeting | null {
  const waits = hrCall(s)
  if (waits) return slot(waits, DAY_START_MIN, 'ringing')
  const at = s.job.plan && reviewAt(s.job.plan)
  return at?.day === s.clock.day ? slot('review', Math.floor(at.minute), 'scheduled') : null
}
