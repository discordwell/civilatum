// The job: security (zero = fired), heat (the public noticing), the snark stages heat drives, the congressional
// letter at heat 100, and the day-end review with its pay. See docs/DESIGN.md, "Job security, heat and snark".
import type { Ending, GameState, JobState, System } from '../../types'
import { FIRED_ENDINGS } from '../../../content/endings'
import { HEAT_STAGES } from '../../../content/feed'
import { clamp, emit, endGame, fmtClock, isLookingAt, isWorkHours, toast } from '../../util'
import { earn } from '../economy'
import { pickEnding } from '../project/endings'
import { bossReads, freshBoss, nightTexts, pipNotes } from './boss'
import { jobHeadlines, jobNotes, reviewDay } from './review'
import { JOB_TUNING as T } from './tuning'

export { JOB_TUNING } from './tuning'
export { reviewDay } from './review'
export { onPip } from './boss'

/**
 * The lowest job security can go now. (user, 2026-11-29) "a bit of a grace period on the first day is fine but if
 * you're not doing your job, you get fired. ... maybe just for the first day": on day 1, JOB_TUNING.firstDayFloor
 * (or where you already are, if lower); from day 2, 0.
 */
export function securityFloor(s: GameState): number {
  return s.clock.day === 1 ? Math.min(s.job.security, T.firstDayFloor) : 0
}

/**
 * Change job security. Reasons show up in toasts and the day summary. Reaching 0 gets you fired, from day 2: day 1
 * stops at its floor (securityFloor). A change smaller than JOB_TUNING.eventMinDelta (a per-tick drain) raises no
 * 'security' event.
 */
export function adjustSecurity(s: GameState, delta: number, reason: string): void {
  if (!Number.isFinite(delta)) return // a bad number from another unit must not poison the slice
  const before = s.job.security
  s.job.security = clamp(before + delta, securityFloor(s), 100)
  const applied = s.job.security - before
  if (Math.abs(delta) >= T.eventMinDelta && applied !== 0) emit(s, { type: 'security', delta: applied, reason })
  if (s.job.security <= 0) fire(s, reason)
}

/**
 * Change public heat. Positive deltas are scaled by mods.heatGain. Heat reaching 100 sends a congressional letter.
 * A change smaller than JOB_TUNING.eventMinDelta raises no 'heat' event.
 */
export function adjustHeat(s: GameState, delta: number, reason: string): void {
  const scaled = delta > 0 ? delta * s.mods.heatGain : delta
  if (Number.isFinite(scaled)) changeHeat(s, scaled, reason)
}

/** A work item finished. `weight` scales how much it counts toward today's grade. */
export function recordWork(s: GameState, result: 'handled' | 'fumbled' | 'missed', weight = 1): void {
  if (Number.isFinite(weight) && weight > 0) s.job.today[result] += weight
}

/** The snark stage for `heat`, given the stage you are in now (stages fall back only past the hysteresis). */
export function heatStageFor(heat: number, current: number): number {
  let stage = 0
  T.stageAt.forEach((at, i) => {
    const threshold = i < current ? at - T.stageHysteresis : at
    if (heat >= threshold) stage = i + 1
  })
  return stage
}

/** True while today's home-laptop time is more than twice the work-laptop time: heat rises in work hours. */
export function isNeglecting(s: GameState): boolean {
  const t = s.job.today
  return t.secAtHome >= T.neglectGraceSec && t.secAtHome > T.neglectRatio * t.secAtWork
}

function changeHeat(s: GameState, delta: number, reason: string): void {
  const before = s.job.heat
  s.job.heat = clamp(before + delta, 0, 100)
  const applied = s.job.heat - before
  if (Math.abs(delta) >= T.eventMinDelta && applied !== 0) emit(s, { type: 'heat', delta: applied, reason })
  if (s.job.heat >= T.congressAt) congressionalLetter(s)
  syncStage(s)
}

function congressionalLetter(s: GameState): void {
  s.job.today.letters += 1
  s.job.heat = T.congressHeatAfter
  emit(s, { type: 'heat', delta: T.congressHeatAfter - T.congressAt, reason: 'Congressional letter' })
  emit(s, { type: 'congressLetter' })
  toast(s, `A congressional letter arrived. Job security ${T.congressSecurity}.`, 'bad', 'work')
  adjustSecurity(s, T.congressSecurity, LETTER_REASON)
}

function syncStage(s: GameState): void {
  const next = heatStageFor(s.job.heat, s.job.heatStage)
  if (next === s.job.heatStage) return
  const rising = next > s.job.heatStage
  s.job.heatStage = next
  if (next > 0) s.job.heatKnown = true
  emit(s, { type: 'heatStage', stage: next })
  const copy = HEAT_STAGES[next]?.toast
  if (rising && copy) toast(s, copy, 'bad', 'home')
}

const REVIEW_REASON = 'Performance review: '
const LETTER_REASON = 'Congressional letter'

/** What got you fired, from the change that took the last of your job security. */
export function firedCause(s: GameState, reason: string): string {
  if (reason.startsWith(REVIEW_REASON))
    return `Fired by the nightly review: day ${s.clock.day} graded ${reason.slice(REVIEW_REASON.length)}, and the hit took the last of your job security.`
  if (reason === LETTER_REASON) return `Fired over a congressional letter: it cost ${-T.congressSecurity} job security, and you had less than that left.`
  const where = isLookingAt(s, 'work') ? '' : ', while you were away from the work laptop'
  return `Job security ran out at ${fmtClock(s.clock.minute)} on day ${s.clock.day}${where}. The last of it went to: ${reason}.`
}

function fire(s: GameState, reason: string): void {
  if (s.ending) return
  // The same rule the win path uses: a story whose condition holds, else one that needs none.
  const e = pickEnding(s, FIRED_ENDINGS)
  endGame(s, 'fired', e.title, e.text)
  const ending = s.ending as Ending | null // endGame just set it
  if (ending) ending.cause = firedCause(s, reason)
}

function freshToday(s: GameState): JobState['today'] {
  return {
    handled: 0,
    fumbled: 0,
    missed: 0,
    secAtWork: 0,
    secAtHome: 0,
    visibleCommits: 0,
    letters: 0,
    start: { security: s.job.security, heat: s.job.heat, breach: s.incident.breach },
  }
}

export const jobSystem: System = {
  id: 'job',
  init(s) {
    s.job = {
      security: T.startSecurity,
      heat: 0,
      salaryPerDay: T.salaryPerDay,
      today: { handled: 0, fumbled: 0, missed: 0, secAtWork: 0, secAtHome: 0, visibleCommits: 0, letters: 0, start: { security: T.startSecurity, heat: 0, breach: 0 } },
      lastGrade: '-',
      heatStage: 0,
      heatKnown: false,
      boss: freshBoss(),
      losses: [],
      plan: null,
      call: null,
    }
  },

  onDayStart(s) {
    if (s.clock.day > 1) changeHeat(s, -T.overnightHeatDecay, 'A night off the feed')
    s.job.today = freshToday(s)
  },

  tick(s, dt) {
    const t = s.job.today
    const working = isWorkHours(s)
    if (working) {
      if (isLookingAt(s, 'work')) t.secAtWork += dt
      else if (isLookingAt(s, 'home')) t.secAtHome += dt
      if (isNeglecting(s)) adjustHeat(s, T.neglectHeatPerSec * dt, 'Neglecting the job')
    }
    if (s.mods.heatDecay > 0) changeHeat(s, -s.mods.heatDecay * dt, 'Cooling off')
    if (working && s.job.heatStage > 0) adjustSecurity(s, -T.stageSecurityDrainPerSec * s.job.heatStage * dt, 'The internet is talking about you')
    bossReads(s)
  },

  onEvent(s, ev) {
    if (ev.type !== 'output' || !ev.visible || !(Number.isFinite(ev.units) && ev.units > 0)) return
    // The project sends the visible share of work-hours output (commitVisibility already applied).
    s.job.today.visibleCommits += ev.units
    const mult = s.incident.active ? T.breachCommitMult : 1
    adjustHeat(s, ev.units * T.commitHeatPerUnit * mult, 'Public commits')
  },

  onDayEnd(s, summary) {
    const review = reviewDay(s.job.today)
    summary.grade = review.letter
    s.job.lastGrade = review.letter

    const salary = Math.round(s.job.salaryPerDay * s.mods.salaryMult)
    earn(s, salary, 'Salary')
    summary.money.push({ label: 'Salary', amount: salary, tone: 'good' })
    const bonus = T.grade.bonus[review.band]
    if (bonus) {
      const label = `Bonus for ${review.band === 'A' ? 'an' : 'a'} ${review.band}`
      earn(s, bonus, label)
      summary.money.push({ label, amount: bonus, tone: 'good' })
    }

    const penalty = T.grade.security[review.band]
    const before = s.job.security
    if (penalty) adjustSecurity(s, penalty, `${REVIEW_REASON}${review.letter}`)
    // What it took: at day 1's floor a D or F takes nothing, and the night says nothing of a cost.
    const cost = Math.round(before - s.job.security)
    summary.notes.push(...jobNotes(s, review))
    if (cost > 0) summary.notes.push({ label: `The review cost ${cost} job security`, tone: 'bad' })
    summary.notes.push(...nightTexts(s))
    summary.notes.push(...pipNotes(s))
    summary.headlines.push(...jobHeadlines(s))
  },
}
