// Where the run is heading (play-w3f: a careful player made about 2% of the game a day and nothing said the pace was
// behind). One pure function of the state: the day VIBESLOP publishes if the next days go at the run's pace, and how
// that day reads in the clock's own lines, as the ending reads it: Early, On time or Late. Late has no end and no day
// ends the run (user, 2026-12-19: "let's not have a time limit or fail state"), so the forecast informs and threatens
// nothing. The bench, the night summary and the top bar's meter all print it, so they never disagree.
import { TIERS } from '../../builds'
import { ENDING_SCREEN, PACE_TEXT, SCALE_TEXT } from '../../content/screens'
import { AGENTS } from '../../sim/systems/agents'
import { TOTAL_POINTS, unstamped } from '../../sim/systems/build'
import { CLOCK, paceOf } from '../../sim/systems/clock'
import type { GameState } from '../../sim/types'

/** How a publishing day reads: the clock's early, on time and late, as the ending screen reads it. */
export type PaceWord = 'early' | 'onTime' | 'late'

export interface Forecast {
  /** The stream day VIBESLOP is published on at this pace; null when the run has built nothing. */
  day: number | null
  /** The day's word; null with no day (nothing is built, so there is no pace yet). */
  word: PaceWord | null
  /** Every build point is in: only the playtest stamps are left, and they are not paced by points. */
  built: boolean
  /**
   * Agents' points a stream day at this pace (a new project's boosted points counted as the agents made them): the
   * run's average, or the last day's when faster.
   */
  perDay: number
}

/**
 * The agents' points it takes to build VIBESLOP from `from` to `to` build points. Under the first playable build a new
 * project's points count AGENTS.greenfield times (agents jobs.ts greenfield), so its first 300 take a third of the
 * work. Measured in the agents' points, a fast first day does not promise a fast second one.
 */
export function workBetween(from: number, to: number): number {
  const line = TIERS[1]!.points
  const lo = Math.max(0, Math.min(from, to))
  const hi = Math.max(lo, to)
  const under = Math.max(0, Math.min(hi, line) - lo)
  return under / AGENTS.greenfield + (hi - lo - under)
}

/**
 * The run's pace, and where it leads: the run's own average a stream day, or the last stream day's when that is faster.
 * One stream day is a noisy sample (verify-teach-w3g-r1: read alone, a day after a bench purchase, when the money ran
 * thin, told a player who published on day 14 "day 23", nine days late), so the average is the floor, and the last
 * day leads when the player has sped up. A day a guest came counts the visit's share of it at the run's average, and
 * the rest as it went: the guest's tokens and agents are a gift, not a pace the player keeps, while the rest of the day
 * is (fix-screens-w3i-r3: counted all at the run's average, a guest's day hid what the player changed that day, and the
 * bench after a second terminal opened on such a day read as if it had not; a guest comes on about a day in four, and
 * the visit is 180 s of the 360).
 *
 * The last day's window is one stream day long: on the bench it is yesterday, on the night summary today, and live it
 * is today so far plus the rest of the day at the pace the bench read (yesterday's, or the run's average when faster)
 * times `ratio`, today's desk against the one the day opened with (opening.ts todayRatio): live right after a lever,
 * the forecast is the bench's "With today's changes" (verify-teach-w3g-r2: it read yesterday's pace, day 39, for two
 * minutes after the bench said day 13). The average counts the stream days behind us, today's share included. So the
 * forecast moves smoothly from the bench's to the summary's, and the summary and the next bench agree. A day that ended
 * early still counts as a day: the rest of it is lost. Null once published, on the endings, and live on a day with no
 * yesterday: day 1's stream has only its own minutes to go on, and read live they swung by tens in red (71, 40, 44 in
 * its first two minutes: verify-teach-w3g-r3b), telling a new player he had failed before he knew a lever existed
 * (play-first10: "at this pace: never" at 1:00). The top bar says what the build is heading for instead (ProjectMeter).
 */
export function forecast(s: GameState, ratio = 1): Forecast | null {
  const c = s.clock
  const b = s.build
  if (b.published || (c.phase !== 'bench' && c.phase !== 'live' && c.phase !== 'summary')) return null
  const done = streamed(s)
  const days = c.day - 1 + done // stream days behind us
  const y = b.yesterday
  if (days <= 0 || (!y && c.phase === 'live')) return null
  const run = workBetween(0, b.points) / days
  const today = c.phase === 'bench' ? 0 : b.today.points
  const open = b.points - today // build points when today's stream opened
  const g = s.guests
  const guest = g.today.guests.length > 0 && c.phase !== 'bench'
  const made = workBetween(open, b.points)
  let work = guest ? kept(made, run * done, g.today.visitSec / Math.max(done * CLOCK.liveSec, 1e-9)) : made
  let span = done
  let floor = run
  if (y && done < 1) {
    const was = workBetween(open - y.points, open)
    const visited = (g.yesterday?.guests.length ?? 0) > 0
    const last = visited ? kept(was, run, g.yesterday!.visitSec / CLOCK.liveSec) : was
    const k = guest ? 1 : ratio // a guest's agents are part of the gift: the rest of the day at the opening desk
    work += (1 - done) * Math.max(last, run) * k
    floor = run * (done + (1 - done) * k) // the run's average, for the rest of the day at today's desk too
    span = 1
  }
  const perDay = Math.max(span > 0 ? work / span : 0, floor)
  const day = dayAt(s, perDay)
  return { day, word: wordOf(day), built: workBetween(b.points, TOTAL_POINTS) <= 1e-6, perDay }
}

/** A guest's day as the player keeps it: the `visit` share of it at the run's `average`, the rest of its `work`. */
const kept = (work: number, average: number, visit: number): number =>
  work - (work - average) * Math.min(1, Math.max(0, visit))

/** The share of today's stream behind us: none on the bench, all of it on the night summary. */
const streamed = (s: GameState): number =>
  s.clock.phase === 'live' ? Math.min(1, s.clock.sec / CLOCK.liveSec) : s.clock.phase === 'summary' ? 1 : 0

/**
 * The stream day the build is all in at `perDay` agents' points a day, from where the run stands now: the rest of
 * today's stream comes first, and after the summary tomorrow's. Null when the pace builds nothing.
 */
export function dayAt(s: GameState, perDay: number): number | null {
  const c = s.clock
  const left = workBetween(s.build.points, TOTAL_POINTS)
  if (left <= 1e-6) return c.day + (c.phase === 'summary' ? 1 : 0)
  if (perDay <= 1e-6) return null
  return c.day + Math.max(0, Math.ceil(left / perDay - (1 - streamed(s))))
}

/** A forecast's word for a day: the clock's early, on time and late; none with no day. */
export const wordOf = (day: number | null): PaceWord | null => (day === null ? null : paceOf(day))

const fill = (t: string, v: Record<string, string | number>): string =>
  t.replace(/\{(\w+)\}/g, (a, k: string) => String(v[k] ?? a))

/** A forecast's word as the screens print it: the ending screen's Early, On time and Late. */
export const paceWordText = (w: PaceWord): string => ENDING_SCREEN.pace[w]

/** The score in the ending's words: "The day you publish is the score: Early by day 6, On time on days 7 to 10, ...". */
export const scaleLine = (): string =>
  fill(SCALE_TEXT, {
    early: ENDING_SCREEN.pace.early,
    earlyBy: CLOCK.earlyBy,
    onTime: ENDING_SCREEN.pace.onTime,
    onTimeFrom: CLOCK.earlyBy + 1,
    onTimeTo: CLOCK.lateFrom - 1,
    late: ENDING_SCREEN.pace.late,
  })

/** The forecast in one sentence: "At this pace: published on day 31." With every point in, the stamps left. */
export function paceSentence(s: GameState, f: Forecast): string {
  if (f.built) return builtLine(s)
  return f.day === null ? PACE_TEXT.none : fill(PACE_TEXT.sentence, { day: f.day })
}

/** With every point in: the features still to stamp. */
export function builtLine(s: GameState): string {
  const left = unstamped(s).length
  return left === 1 ? PACE_TEXT.builtOne : fill(PACE_TEXT.built, { left: `${left} features` })
}

/** The bench's big line: the day, no pace yet, or the stamps left. */
export function paceDayLine(s: GameState, f: Forecast): string {
  if (f.built) return builtLine(s)
  return f.day === null ? PACE_TEXT.none : fill(PACE_TEXT.day, { day: f.day })
}

/** The top bar's line under its build meter: "at this pace: day 31, Late", or no pace yet. */
export const paceShort = (f: Forecast): string =>
  f.day === null || !f.word ? PACE_TEXT.shortNone : fill(PACE_TEXT.short, { day: f.day, word: paceWordText(f.word) })

/** The top bar's tooltip: "At this pace: published on day 31, Late.", or the stamps left, or no pace yet. */
export function paceTip(s: GameState, f: Forecast): string {
  if (f.built || f.day === null || !f.word) return paceSentence(s, f)
  return fill(PACE_TEXT.tip, { day: f.day, word: paceWordText(f.word) })
}
