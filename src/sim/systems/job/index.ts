// The job: security (zero = fired), heat (the public noticing), the snark stages heat drives, the congressional
// letter at heat 100, and the day-end review with its pay. See docs/DESIGN.md, "Job security, heat and snark".
import type { GameState, JobCause, JobState, PlanGoal, System } from '../../types'
import { SIM_MIN_PER_SEC } from '../../types'
import { FIRED_ENDINGS } from '../../../content/endings'
import type { EndingText } from '../../../content/endings'
import { HEAT_STAGES } from '../../../content/feed'
import { PLAN_ENDINGS } from '../../../content/hr'
import { canUse, clamp, emit, endGame, fmtClock, isLookingAt, isWorkHours, toast } from '../../util'
import { earn } from '../economy'
import { pickEnding } from '../project/endings'
import { bossReads, freshBoss, nightTexts, noteSecond, planNotes, sendMorningTip, sendSignOff } from './boss'
import { causeOf, lossesToday, recordPoints, recordThings } from './causes'
import { PLAN_AT, callIn, callPlan, changesMade, hangUp, passesPlan, plansLeft, tickAtDesk } from './plan'
import { jobHeadlines, jobNotes, reviewDay } from './review'
import { JOB_TUNING as T } from './tuning'

export { JOB_TUNING } from './tuning'
export { reviewDay } from './review'
export { callIn, hrWaits, plansLeft } from './plan'
export { tipCause, worstOf } from './causes'

/**
 * The lowest job security can go now. With HR waiting it cannot fall at all (user, 2026-12-22: "You can pause further
 * declines until that starts"). Off a plan it cannot fall past the rung that brings one. (user, 2026-11-29) "a bit of a
 * grace period on the first day is fine but if you're not doing your job, you get fired. ... maybe just for the first
 * day": on day 1, never under JOB_TUNING.firstDayFloor. On a plan, from day 2: 0.
 */
export function securityFloor(s: GameState): number {
  const now = s.job.security
  if (s.job.plan?.stage === 'called') return now
  return Math.min(now, Math.max(s.job.plan ? 0 : PLAN_AT, s.clock.day === 1 ? T.firstDayFloor : 0))
}

/**
 * Change job security. `cause` is the line of HR's record a loss goes on (job/causes.ts); a gain names what it was for.
 * Reasons show up in toasts and the day summary. Falling to PLAN_AT brings a plan, and with none left a firing; climbing
 * back closes it; 0 is a firing. A change smaller than JOB_TUNING.eventMinDelta (a per-tick drain) raises no 'security'
 * event.
 */
export function adjustSecurity(s: GameState, delta: number, reason: string, cause: JobCause): void {
  if (!Number.isFinite(delta)) return // a bad number from another unit must not poison the slice
  const before = s.job.security
  s.job.security = clamp(before + delta, securityFloor(s), 100)
  const applied = s.job.security - before
  if (applied < 0) recordPoints(s, cause, -applied)
  if (Math.abs(delta) >= T.eventMinDelta && applied !== 0) emit(s, { type: 'security', delta: applied, reason })
  if (s.job.security <= 0) return fire(s, firedCause(s, reason))
  if (s.job.plan) {
    if (!passesPlan(s.job.security)) return
    s.job.plan = null
    emit(s, { type: 'planOver', passed: true })
  } else if (delta < 0 && s.job.security <= PLAN_AT) {
    if (plansLeft(s)) callPlan(s)
    else if (s.clock.day > 1) fire(s, `Job security fell to ${PLAN_AT} again on day ${s.clock.day}, after ${s.job.boss.pips} improvement plans. HR does not have another one.`, PLAN_ENDINGS)
  }
}

/**
 * A run saved on the plan as it was before 2026-12-22, which had no call and no deadline: HR's plan is called today, from
 * PLAN_AT up as every plan is. Your boss has texted about it already.
 */
export function resumeOldPlan(s: GameState): void {
  s.job.boss.pips = Math.min(s.job.boss.pips, T.plan.days.length) - 1 // callPlan counts it again
  s.job.security = Math.max(s.job.security, PLAN_AT)
  callPlan(s)
}

/** HR signs off a change you made: the points go back on that moment, and she says so on your phone. */
function signOff(s: GameState, { kind }: PlanGoal): void {
  emit(s, { type: 'planGoal', kind, points: T.plan.boost })
  sendSignOff(s, kind)
  adjustSecurity(s, T.plan.boost, 'HR signed off a change', kind)
}

/** 5 PM on the plan's last day, and job security is still under what it asked for. */
function planRunsOut(s: GameState): void {
  const plan = s.job.plan
  if (!plan || s.clock.day < plan.dueDay) return
  emit(s, { type: 'planOver', passed: false })
  const cause = `The improvement plan ran out at 5:00 PM on day ${s.clock.day}. Job security had to be ${T.boss.offPip} by then, and it was ${Math.round(s.job.security)}.`
  fire(s, cause, PLAN_ENDINGS)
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
  adjustSecurity(s, T.congressSecurity, LETTER_REASON, 'public')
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

/** You are fired. `cause` says what did it, in plain words. */
function fire(s: GameState, cause: string, endings: readonly EndingText[] = FIRED_ENDINGS): void {
  if (s.ending) return
  s.job.call = null
  // The same rule the win path uses: a story whose condition holds, else one that needs none.
  const e = pickEnding(s, endings)
  endGame(s, 'fired', e.title, e.text, '', cause)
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
    s.job.boss.lately = []
    lossesToday(s)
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
    if (working && s.job.heatStage > 0) adjustSecurity(s, -T.stageSecurityDrainPerSec * s.job.heatStage * dt, 'The internet is talking about you', 'public')
    if (s.work.presence === 'away') recordThings(s, 'away', dt * SIM_MIN_PER_SEC)
    for (const goal of tickAtDesk(s, dt)) signOff(s, goal)
    if (Math.floor(s.clock.elapsedSec) > Math.floor(s.clock.elapsedSec - dt)) noteSecond(s)
    if (s.clock.phase === 'day') bossReads(s)
  },

  handle(s, a) {
    switch (a.type) {
      case 'job/joinCall': // from the brief it is core's: it starts the day
        if (canUse(s, 'work')) callIn(s)
        return true
      case 'job/endCall':
        hangUp(s)
        return true
      default:
        return false
    }
  },

  onEvent(s, ev) {
    const cause = causeOf(ev)
    if (cause) recordThings(s, cause)
    for (const goal of changesMade(s, ev)) signOff(s, goal)
    if (ev.type === 'dayStart') sendMorningTip(s)
    if (ev.type === 'workHoursEnd') planRunsOut(s)
    if (ev.type !== 'output' || !ev.visible || !(Number.isFinite(ev.units) && ev.units > 0)) return
    // The project sends the visible share of work-hours output (commitVisibility already applied).
    s.job.today.visibleCommits += ev.units
    const mult = s.incident.active ? T.breachCommitMult : 1
    adjustHeat(s, ev.units * T.commitHeatPerUnit * mult, 'Public commits')
  },

  onDayEnd(s, summary) {
    s.job.call = null // she had just rung: the night is quieter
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
    if (penalty) {
      recordThings(s, 'review')
      adjustSecurity(s, penalty, `${REVIEW_REASON}${review.letter}`, 'review')
    }
    // What it took: at day 1's floor a D or F takes nothing, and the night says nothing of a cost.
    const cost = Math.round(before - s.job.security)
    summary.notes.push(...jobNotes(s, review))
    if (cost > 0) summary.notes.push({ label: `The review cost ${cost} job security`, tone: 'bad' })
    summary.notes.push(...nightTexts(s))
    summary.notes.unshift(...planNotes(s)) // first: a busy day's remarks run past the foot of the form
    summary.headlines.push(...jobHeadlines(s))
  },
}
