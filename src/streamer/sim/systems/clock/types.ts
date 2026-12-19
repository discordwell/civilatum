// The clock: days, phases, the stream's six minutes, and how the run ends (SPEC section 3).

/**
 * bench: before a stream, untimed (harnesses, upgrades, yesterday's receipts, the layout). live: the stream.
 * summary: the night after. won: published. lost: never entered since 2026-12-19 (user: "let's not have a time limit
 * or fail state"); kept for the screens until the sweep after wave 3i removes it.
 */
export type Phase = 'bench' | 'live' | 'summary' | 'won' | 'lost'

/** How a stream ended: the clock ran out, chat left (15 s at interest 0), the player ended it, or it was published. */
export type EndReason = 'time' | 'dead' | 'quit' | 'won'

/**
 * How a run used to be lost: channel, three dead streams in a row; season, day 20 ended unpublished. Nothing sets it
 * since 2026-12-19; kept for the screens until the sweep.
 */
export type LostBy = 'channel' | 'season'

/** When the game was published. Lower is better: earlier day, then earlier in the stream. */
export interface Score {
  day: number
  sec: number // real seconds into that day's stream
}

export interface ClockState {
  day: number // 1-based, with no last day: it runs on until the game is published
  phase: Phase
  sec: number // real seconds into today's stream, 0..360; 12:00 PM at 0, 12:00 AM at 360
  paused: boolean
  ending: EndReason | null // set during a tick by whatever ends the stream; the core ends it when the tick is done
  endedBy: EndReason | null // how the last stream ended, for the summary
  deadStreak: number // dead streams in a row; ends nothing
  score: Score | null // set on publishing
  lostBy: LostBy | null // always null since 2026-12-19: nothing loses a run (kept for the screens until the sweep)
}

export type ClockAction =
  | { type: 'clock/goLive' } // bench -> live
  | { type: 'clock/endStream' } // end today's stream early; nothing pays per minute left, so it only costs the day
  | { type: 'clock/nextDay' } // summary -> the next day's bench
  | { type: 'clock/pause'; paused: boolean }

export type ClockEvent =
  | { type: 'clock/bench'; day: number }
  | { type: 'clock/live'; day: number }
  | { type: 'clock/paused'; paused: boolean } // the live stream paused or resumed
  | { type: 'clock/end'; day: number; by: EndReason }
  | { type: 'clock/won'; day: number; sec: number }
  | { type: 'clock/lost'; by: LostBy } // never emitted since 2026-12-19; kept for the screens until the sweep

export interface ClockTypes {
  slice: ClockState
  action: ClockAction
  event: ClockEvent
}
