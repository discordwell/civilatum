// Deadwatch in the sim (stream.md 11, SPEC 9): the match runs at frame rate in its window and reports about once a
// second through deadwatch/report. The system turns reports into what the audience reads (skill, autopilot, idle) and
// into chat's moments (headshots, multikills, deaths). It never sees a frame of the match.
import type { DeadwatchReport, DeadwatchStatus } from '../../../deadwatch/report'
import type { Phase } from '../../../deadwatch/engine'

export interface DeadwatchSimState {
  /**
   * The last report this stream, at clock sec; null before the first. With its idle seconds, how long the keys have been
   * back on the match, whether the hands have played it since, and whether its window is the one kept through their
   * time away, whether the hands have still to touch it after a trip, whether the keys were on it, the match's phase, and
   * whether the hands shot in the report's window (DeadwatchReport idleSec, backSec, playedBack, lent, waiting, focused,
   * phase, window).
   */
  last: {
    at: number
    perf: number
    status: DeadwatchStatus
    idleSec: number
    backSec: number
    playedBack: boolean
    lent: boolean
    waiting: boolean
    focused: boolean
    phase: Phase
    fired: boolean
    hurt: boolean // one of the dead got to him since the report before
  } | null
  /** Clock sec of the last hit reported this stream; null before the first. */
  hitAt: number | null
  /** Clock sec the reports began to say the keys are elsewhere ("unfocused"); null while they do not. */
  awayFrom: number | null
  /** Clock sec Deadwatch came on stream; null while it is off. */
  airFrom: number | null
  /** Clock sec before which Deadwatch raises no new moment (DEADWATCH.momentGapSec after the last). */
  momentUntil: number
  /** Matches won in a row, as the match last reported: a run carried on from a save goes on with it. */
  streak: number
  /** How the play last read while Deadwatch was on stream; null while it is off stream. */
  reading: DeadwatchStatus['kind'] | null
  /** Today's matches as chat saw them, for the night's summary. Seconds count only while Deadwatch is on stream. */
  today: { kills: number; headshots: number; deaths: number; playSec: number; autopilotSec: number; idleSec: number }
}

export type DeadwatchAction = { type: 'deadwatch/report'; report: DeadwatchReport }

export type DeadwatchEvent =
  // How the play reads on stream changed: active, idle (chat: "AFK?") or autopilot (chat: "wake up").
  | { type: 'deadwatch/status'; status: DeadwatchStatus }
  | { type: 'deadwatch/killed' }
  | { type: 'deadwatch/cleared' } // a wave is over, or with it the match

export interface DeadwatchTypes {
  slice: DeadwatchSimState
  action: DeadwatchAction
  event: DeadwatchEvent
}
