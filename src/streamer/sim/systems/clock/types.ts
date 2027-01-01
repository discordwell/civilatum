// The clock: days, phases, the stream's six minutes, and how the run ends (SPEC section 3).

/**
 * offline: a day before its stream (day 1's setting up, day 2's cutscene; the page goes straight on from the others).
 * live: the stream. summary: the night after. won: published, and the card with the receipt is up; from there he goes on (clock/goOn) or begins a new run.
 */
export type Phase = 'offline' | 'live' | 'summary' | 'won'

/** How a stream ended: the clock ran out, chat left (15 s at interest 0), the player ended it, or it was published. */
export type EndReason = 'time' | 'dead' | 'quit' | 'won'

/** When the game was published. Lower is better: earlier day, then earlier in the stream. */
export interface Score {
  day: number
  sec: number // real seconds into that day's stream
}

export interface ClockState {
  day: number // 1-based, with no last day
  phase: Phase
  // Real seconds into today's stream; 12:00 PM at 0, 12:00 AM at 360, and more to finish what is on (CLOCK.overSec) or a sentence (waitsForLine).
  sec: number
  paused: boolean
  ending: EndReason | null // set during a tick by whatever ends the stream; the core ends it when the tick is done
  endedBy: EndReason | null // how the last stream ended, for the summary
  deadStreak: number // dead streams in a row; ends nothing
  score: Score | null // set at the second P, before the show, and never again
}

export type ClockAction =
  | { type: 'clock/goLive' } // offline -> live
  | { type: 'clock/endStream' } // end today's stream early; nothing pays per minute left, so it only costs the day
  | { type: 'clock/skipTutorial' } // (user, 2026-12-22) "if you've played before you have an option to skip the tutorial"
  | { type: 'clock/nextDay' } // summary -> the next day, offline
  | { type: 'clock/goOn' } // won -> the next day, offline: his game is out, and he streams on (sim/afterwards.ts)
  | { type: 'clock/pause'; paused: boolean }

export type ClockEvent =
  | { type: 'clock/offline'; day: number }
  | { type: 'clock/live'; day: number }
  | { type: 'clock/paused'; paused: boolean } // the live stream paused or resumed
  | { type: 'clock/overtime' } // midnight, and it waits until he has finished his ride
  | { type: 'clock/end'; day: number; by: EndReason }
  | { type: 'clock/won'; day: number } // the show is over

export interface ClockTypes {
  slice: ClockState
  action: ClockAction
  event: ClockEvent
}
