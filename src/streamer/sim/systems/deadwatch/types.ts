// Deadwatch in the sim (stream.md 11, SPEC 9): the match runs at frame rate in its window and reports about once a
// second through deadwatch/report. The system turns reports into what the audience reads (skill, autopilot, idle) and
// into chat's moments (headshots, multikills, deaths). It never sees a frame of the match.
import type { DeadwatchReport, DeadwatchStatus } from '../../../deadwatch/report'

export interface DeadwatchSimState {
  /** The last report this stream, at clock sec; null before the first. */
  last: { at: number; perf: number; status: DeadwatchStatus } | null
  /** Clock sec the reports began to say the keys are elsewhere ("unfocused"); null while they do not. */
  awayFrom: number | null
  /** Clock sec before which Deadwatch raises no new moment (DEADWATCH.momentGapSec after the last). */
  momentUntil: number
  /** How the play last read while Deadwatch was on stream; null while it is off stream. */
  reading: DeadwatchStatus['kind'] | null
  /** Today's matches as chat saw them, for the night's summary. Seconds count only while Deadwatch is on stream. */
  today: { kills: number; headshots: number; deaths: number; playSec: number; autopilotSec: number; idleSec: number }
}

export type DeadwatchAction = { type: 'deadwatch/report'; report: DeadwatchReport }

export type DeadwatchEvent =
  // How the play reads on stream changed: active, idle (chat: "AFK?") or autopilot (chat: "wake up").
  { type: 'deadwatch/status'; status: DeadwatchStatus }

export interface DeadwatchTypes {
  slice: DeadwatchSimState
  action: DeadwatchAction
  event: DeadwatchEvent
}
