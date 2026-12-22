// Where the run is heading (play-w3f: a careful player made about 2% of the game a day and nothing said the pace was
// behind). One pure function of the state: the day VIBESLOP publishes if the next days go at the run's pace, and how
// that day reads in the clock's own lines, as the ending reads it: Early, On time or Late. Late has no end and no day
// ends the run (user, 2026-12-19: "let's not have a time limit or fail state"), so the forecast informs and threatens
// nothing. The bench, the night summary and the top bar's meter all print it, so they never disagree.
import { TIERS, longestTest } from '../../builds'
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
  const usual = b.testSec / (days * CLOCK.liveSec) // the share of its stream the run spends in playtests
  const cost = testCost(s, days)
  const evened = (work: number, share: number): number => even(work, share, usual, cost)
  const today = c.phase === 'bench' ? 0 : b.today.points
  const open = b.points - today // build points when today's stream opened
  const g = s.guests
  const guest = g.today.guests.length > 0 && c.phase !== 'bench'
  const made = evened(workBetween(open, b.points), b.today.testSec / Math.max(done * CLOCK.liveSec, 1e-9))
  let work = guest ? kept(made, run * done, g.today.visitSec / Math.max(done * CLOCK.liveSec, 1e-9)) : made
  let span = done
  let floor = run
  if (y && done < 1) {
    const was = evened(workBetween(open - y.points, open), y.testSec / CLOCK.liveSec)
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

/**
 * A day's `work` as if it had spent the run's `usual` share of its stream in playtests, not its own `share`: what the
 * day says of the pace once its stamping is counted. A day spent stamping built less because the hands were in the
 * Roblox window, and the stamps it earned are work the run has done (verify-screens-w3i-r5: careful seed 1490's day 6
 * went to four playtests and a stamp, and the next bench said day 19 to a run that published on day 15). A day that
 * tested less than usual counts for less: the days ahead will test. Each second in playtests is taken to cost `cost` of
 * a second's building, as the run has measured it (testCost); shares count up to MOST_TESTED of a day.
 */
function even(work: number, share: number, usual: number, cost: number): number {
  const part = (x: number) => cost * Math.min(Math.max(x, 0), MOST_TESTED)
  return (work * (1 - part(usual))) / (1 - part(share))
}

/**
 * The share of a second's building that a second of playtesting costs, as this run has measured it: 1 less its build
 * work a second while a playtest ran over its work a second otherwise, 0 to 1. Agents go on building while the player
 * drives (verify-playtest-w3k-r1: careful seed 2730's day 7 spent 199 s of 360 in playtests and still made 84% of the
 * run's average day; counted as a day with no building in its tests, it read as 1.84 days' work and the next bench said
 * day 16 to a run that published on day 21). On 6 runs of careful and average players it measured 0.2 to 0.7 by the
 * middle of the run. 0 until the run has tested. Points that land in a playtest count as work one for one: the new
 * project's boost (workBetween) is spent before the first playtest that lasts.
 */
function testCost(s: GameState, days: number): number {
  const b = s.build
  const outSec = days * CLOCK.liveSec - b.testSec
  if (b.testSec <= 0 || outSec <= 0) return 0
  const outside = (workBetween(0, b.points) - b.testPoints) / outSec
  if (outside <= 0) return 0
  return Math.min(1, Math.max(0, 1 - b.testPoints / b.testSec / outside))
}

/** The most of a day `even` counts as spent in playtests: a day all in tests still built a little, by its agents. */
const MOST_TESTED = 0.8

/** A guest's day as the player keeps it: the `visit` share of it at the run's `average`, the rest of its `work`. */
const kept = (work: number, average: number, visit: number): number =>
  work - (work - average) * Math.min(1, Math.max(0, visit))

/** The share of today's stream behind us: none on the bench, all of it on the night summary. */
const streamed = (s: GameState): number =>
  s.clock.phase === 'live' ? Math.min(1, s.clock.sec / CLOCK.liveSec) : s.clock.phase === 'summary' ? 1 : 0

/**
 * The stream day VIBESLOP can be published on at `perDay` agents' points a day, from where the run stands now: the
 * rest of today's stream comes first, and after the summary tomorrow's. That is the day the last point lands when the
 * rest of that day holds the playtest that stamps what is still unstamped (the last build's longest, STAMP_DAY of a
 * day), else the next: never a day on which the stamps could not be done. Null when the pace builds nothing.
 */
export function dayAt(s: GameState, perDay: number): number | null {
  const c = s.clock
  const tail = unstamped(s).length > 0 ? STAMP_DAY : 0
  const end = lastPointIn(s, perDay)
  if (end === null) return null
  const at = streamed(s)
  if (end === at) return c.day + (c.phase === 'summary' || at + tail > 1 ? 1 : 0)
  const k = Math.max(0, Math.ceil(end - 1)) // the days after today's it lands on
  return c.day + k + (end - k + tail > 1 ? 1 : 0)
}

/** Stream days from this morning's start to the last point at `perDay` agents' points a day; null when it builds nothing. */
export function lastPointIn(s: GameState, perDay: number): number | null {
  const left = workBetween(s.build.points, TOTAL_POINTS)
  if (left <= 1e-6) return streamed(s)
  return perDay <= 1e-6 ? null : streamed(s) + left / perDay
}

/**
 * The share of a stream day the last build's longest playtest takes: what stamping needs after the last point, at the
 * least. A run ends in playtests of a nearly finished game and that is meant: "honestly if you move towards playtests
 * when your game is actually getting good THIS IS TOTALLY FINE AND GOOD EMERGENT GAMEPLAY" (user, 2026-12-20),
 * measured as a share of the run: "maybe if it's like 3/8 days that's too much, but 3/15 feels absolutely fine"
 * (user, 2026-12-20). So the forecast counts those days as the run's last work, never as slow.
 */
export const STAMP_DAY = longestTest(TIERS[TIERS.length - 1]!.tier) / CLOCK.liveSec

/** A forecast's word for a day: the clock's early, on time and late; none with no day. */
export const wordOf = (day: number | null): PaceWord | null => (day === null ? null : paceOf(day))

const fill = (t: string, v: Record<string, string | number>): string =>
  t.replace(/\{(\w+)\}/g, (a, k: string) => String(v[k] ?? a))

/**
 * A forecast's word as the screens print it before a run is published: the ending's Early or On time, and nothing for a
 * later day. The day and the lever that brings it sooner say what there is to say. (user, 2026-12-21) "my vision is
 * that, fundamentally, it's sort of a more relaxed experience." Regression (build-money-w3t): the first night could
 * read "day 43 ... Late" to somebody who had played six minutes.
 */
export const paceWordText = (w: PaceWord | null): string | null => (w === null || w === 'late' ? null : ENDING_SCREEN.pace[w])

/** The score in one light line, in the ending's words: "Publish by day 7 and it is Early, by day 15 and it is On time ...". */
export const scaleLine = (): string =>
  fill(SCALE_TEXT, {
    early: ENDING_SCREEN.pace.early,
    earlyBy: CLOCK.earlyBy,
    onTime: ENDING_SCREEN.pace.onTime,
    onTimeTo: CLOCK.lateFrom - 1,
    late: ENDING_SCREEN.pace.late.toLowerCase(),
  })

/** The forecast in one sentence: "At this pace: published on day 31." With every point in, the stamps left. */
export function paceSentence(s: GameState, f: Forecast): string {
  if (f.built) return builtLine(s)
  return f.day === null ? PACE_TEXT.none : fill(PACE_TEXT.sentence, { day: f.day })
}

/** With every point in: the features still to stamp, or that only Publish is left. */
export function builtLine(s: GameState): string {
  const left = unstamped(s).length
  if (left === 0) return PACE_TEXT.builtAll
  return left === 1 ? PACE_TEXT.builtOne : fill(PACE_TEXT.built, { left: `${left} features` })
}

/** The bench's big line: the day, no pace yet, or the stamps left. */
export function paceDayLine(s: GameState, f: Forecast): string {
  if (f.built) return builtLine(s)
  return f.day === null ? PACE_TEXT.none : fill(PACE_TEXT.day, { day: f.day })
}

/** The top bar's line under its build meter: "at this pace: day 12, On time", "at this pace: day 31", or no pace yet. */
export function paceShort(f: Forecast): string {
  if (f.day === null) return PACE_TEXT.shortNone
  const word = paceWordText(f.word)
  return fill(word ? PACE_TEXT.short : PACE_TEXT.shortDay, { day: f.day, word: word ?? '' })
}

/** The top bar's tooltip: "At this pace: published on day 12, On time.", the day alone, the stamps left, or no pace. */
export function paceTip(s: GameState, f: Forecast): string {
  const word = paceWordText(f.word)
  if (f.built || f.day === null || !word) return paceSentence(s, f)
  return fill(PACE_TEXT.tip, { day: f.day, word })
}
