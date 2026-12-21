// Overlock in the sim (stream.md 11, SPEC 9): the match runs at frame rate in its window and reports about once a
// second through overlock/report. The system turns reports into what the audience reads (skill, autopilot, idle) and
// into chat's moments (headshots, multikills, deaths). It never sees a frame of the match.
import type { OverlockReport, OverlockStatus } from '../../../overlock/report'
import type { Phase } from '../../../overlock/engine'

export interface OverlockSimState {
  /**
   * The last report this stream, at clock sec; null before the first. With its idle seconds, how long the keys have been
   * back on the match, whether the hands have played it since, and whether its window is the one kept through their
   * time away, whether the hands have still to touch it after a trip, whether the keys were on it, and the match's phase
   * (OverlockReport idleSec, backSec, playedBack, lent, waiting, focused, phase).
   */
  last: {
    at: number
    perf: number
    status: OverlockStatus
    idleSec: number
    backSec: number
    playedBack: boolean
    lent: boolean
    waiting: boolean
    focused: boolean
    phase: Phase
  } | null
  /** Clock sec the reports began to say the keys are elsewhere ("unfocused"); null while they do not. */
  awayFrom: number | null
  /** Clock sec before which Overlock raises no new moment (OVERLOCK.momentGapSec after the last). */
  momentUntil: number
  /** How the play last read while Overlock was on stream; null while it is off stream. */
  reading: OverlockStatus['kind'] | null
  /** Today's matches as chat saw them, for the night's summary. Seconds count only while Overlock is on stream. */
  today: { kills: number; headshots: number; deaths: number; playSec: number; autopilotSec: number; idleSec: number }
}

export type OverlockAction = { type: 'overlock/report'; report: OverlockReport }

export type OverlockEvent =
  // How the play reads on stream changed: active, idle (chat: "AFK?") or autopilot (chat: "wake up").
  { type: 'overlock/status'; status: OverlockStatus }

export interface OverlockTypes {
  slice: OverlockSimState
  action: OverlockAction
  event: OverlockEvent
}
