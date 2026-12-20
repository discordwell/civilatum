// Streamer Mode's saved run as the front screen sees it, without loading the game: the day it reached, and a way to
// discard it for a new run (play-w3f: with a save the card said "New", Enter resumed it, and nothing started over).
// The game checks a save in full when it opens (src/streamer/ui/save.ts, whose SAVE_KEY this must match: a test in
// src/streamer/ui/screens checks it). A save the game cannot read starts a new run there, and says so.
export const STREAMER_SAVE_KEY = 'streamer/save'

/**
 * The day the saved run opens on, or null when there is none or it cannot be read. A save left in the old lost phase
 * opens on the next day's bench (save.ts fromBeforeSweep), so its card says that day (play3: "Continue day 6" opened
 * day 7).
 */
export function readStreamerRun(): { day: number } | null {
  try {
    const raw = JSON.parse(localStorage.getItem(STREAMER_SAVE_KEY) ?? 'null') as {
      info?: { day?: unknown; phase?: unknown }
    } | null
    const day = raw?.info?.day
    if (typeof day !== 'number' || !Number.isInteger(day) || day < 1) return null
    return { day: raw?.info?.phase === 'lost' ? day + 1 : day }
  } catch {
    return null // storage blocked, or a save that is not JSON: the game decides what to do with it
  }
}

/** Forget the saved run, so the game opens on a new one. */
export function discardStreamerRun(): void {
  try {
    localStorage.removeItem(STREAMER_SAVE_KEY)
  } catch {
    // storage blocked: there is no save to keep either
  }
}

/**
 * New run's one question, worded once for the front screen and the game's pause card and bench menu, with the same keys
 * in all three: Enter starts over, Escape keeps the run (verify-teach-w3g-r1: the front asked "Lose day 3?" with keys,
 * the game "Lose day 3 and start over?" with none).
 */
export const NEW_RUN_TEXT = {
  button: 'New run',
  startOver: 'Start over',
  keep: 'Keep it',
} as const

export const newRunAsk = (day: number): string => `Lose day ${day}?`
