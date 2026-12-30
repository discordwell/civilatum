// The clock's slice and rules. The core runs the day's transitions (offline, live, summary) because they call every
// system; this system keeps time while live, asks for the stream to end, and decides on that end whether the run goes
// on or is won. Nothing loses a run (user, 2026-12-19): "let's not have a time limit or fail state."
import { FALL_SEC } from '../../../gacha/board'
import type { GameState, System } from '../../types'
import { emit } from '../../util'
import { ceremony } from '../build/arrival'
import { handsOnGame, midLine } from '../senses'
import { CLOCK } from './tuning'
import type { EndReason, Score } from './types'

export { CLOCK }

export const clockSystem: System = {
  id: 'clock',
  init(s) {
    s.clock = { day: 1, phase: 'offline', sec: 0, paused: false, ending: null, endedBy: null, deadStreak: 0, score: null }
  },
  tick(s, dt) {
    const c = s.clock
    c.sec += dt
    // Once the game is out the show ends the stream, over midnight too.
    const over = c.sec - CLOCK.liveSec
    // A goal he has reached after midnight has its stamps all the same.
    const most = s.build.playtest?.kept || ceremony(s) ? CLOCK.rideSec + CLOCK.overSec : CLOCK.overSec
    const waits = (over < most && inTheMiddle(s)) || standsStill(s)
    if (over >= 0 && over < dt && overtime(s) !== null) emit(s, { type: 'clock/overtime' })
    if (!s.build.launch && over >= 0 && !waits) endStreamSoon(s, 'time')
  },
  handle(s, a) {
    if (a.type !== 'clock/pause') return false
    if (s.clock.phase !== 'live') return true
    s.clock.paused = a.paused
    emit(s, { type: 'clock/paused', paused: a.paused })
    return true
  },
  // Runs first at the end of a stream (clock is first in SYSTEMS), so every later system sees the phase it ends in.
  // (user, 2026-12-19) "let's not have a time limit or fail state." A run goes on until the game is published: no
  // day, no run of dead streams and no state of money or fans ends it. What a dead stream costs is fans (the
  // audience's onDayEnd), and that is the whole penalty. Regression (build-rules-w3i): three dead streams in a row
  // lost the channel and day 20 ended unpublished lost the season.
  onDayEnd(s) {
    const c = s.clock
    c.sec = Math.min(c.sec, CLOCK.liveSec) // the stream that ran over its midnight ended at it
    if (c.endedBy === 'won') {
      c.phase = 'won'
      emit(s, { type: 'clock/won', day: c.day })
      return
    }
    c.deadStreak = c.endedBy === 'dead' ? c.deadStreak + 1 : 0
    c.phase = 'summary'
  },
}

/**
 * It is midnight, and he is in the middle of a sentence: the day ends once he has said it. Nothing is earned and nobody comes
 * meanwhile (core step), so it may take him as long as he goes on typing. A key he had pressed for something else held a stranger there for 36 seconds, and she
 * did not know what for (2026-12-29).
 */
export const waitsForLine = (s: GameState): boolean => s.clock.phase === 'live' && s.clock.sec >= CLOCK.liveSec && midLine(s, CLOCK.lineSec)

/**
 * It is midnight, and he is in the middle of one of his own games: he plays it to its end, or for as long as he has his hands on it. It had cut off a ride, a race and a
 * climb, on every evening of three newcomers of three (2026-12-29). As with a sentence nothing is earned or built meanwhile: (user, 2026-12-14) "completing your game
 * does not grant you time bonuses".
 */
export function overtime(s: GameState): number | null {
  const left = CLOCK.liveSec + CLOCK.rideSec - s.clock.sec
  const plays = s.build.playtest !== null && !s.build.playtest.kept && handsOnGame(s) === 'roblox' && s.clock.sec - s.senses.playedAt <= CLOCK.handsOffSec
  return s.clock.phase === 'live' && s.clock.sec >= CLOCK.liveSec && left > 0 && plays ? left : null
}

/** Midnight waits for him, and the stream's money, its crowd and its Claudes stand still (core step). */
export const standsStill = (s: GameState): boolean => waitsForLine(s) || overtime(s) !== null

/**
 * A wave is being fought on the stream, balls are on their way down, a light is on over a game's big scene, or a playtest has reached its goal and its stamps
 * are about to fall: midnight waits for it.
 */
function inTheMiddle(s: GameState): boolean {
  if (s.lights.on || s.build.playtest?.kept || ceremony(s)) return true
  if (s.clock.sec - CLOCK.liveSec < FALL_SEC && s.gacha.machine.balls.length > 0) return true
  const { last, airFrom } = s.deadwatch
  return airFrom !== null && last !== null && s.clock.sec - last.at <= 2 && last.phase === 'play' && last.status.kind === 'active'
}

/**
 * Ask for the stream to end when this tick is done. Publishing wins over anything else asked in the same tick; any
 * other first request stands.
 */
export function endStreamSoon(s: GameState, why: EndReason): void {
  if (s.clock.phase !== 'live') return
  if (s.clock.ending === null || why === 'won') s.clock.ending = why
}

/** Day 1 runs on to `sec` once its lessons are done. */
export function jumpTo(s: GameState, sec: number): void {
  s.clock.sec = Math.max(s.clock.sec, sec)
}

/** The game is published now: this is the score. */
export function takeScore(s: GameState): void {
  s.clock.score = { day: s.clock.day, sec: Math.min(s.clock.sec, CLOCK.liveSec) }
}

/** The stream's wall clock: '12:00 PM' at 0 s, '6:28 PM' at 194 s, '12:00 AM' from 360 s on. */
export function clockLabel(sec: number): string {
  const min = Math.floor(CLOCK.startMin + Math.min(sec, CLOCK.liveSec) * CLOCK.minPerSec)
  const h24 = Math.floor(min / 60) % 24
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h12}:${String(min % 60).padStart(2, '0')} ${h24 < 12 ? 'AM' : 'PM'}`
}

/** How a publishing day reads: early, on time or late (the ending screen's pace). Late has no end. */
export const paceOf = (day: number): 'early' | 'onTime' | 'late' =>
  day <= CLOCK.earlyBy ? 'early' : day >= CLOCK.lateFrom ? 'late' : 'onTime'

/** Real seconds of the run used before publishing: the number best scores compare. */
export const scoreValue = (score: Score): number => (score.day - 1) * CLOCK.liveSec + score.sec
