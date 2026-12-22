// The file HR has open on you (job.plan). (user, 2026-12-22) "They schedule a meeting exactly 3 days from the unskippable
// one. ... At the meeting it literally is just: Are you at that 40% mark? ... So once you pass, by the way, you are on
// probation for another week. If you get down to 20 again at the end of any day, they will fire you. After that you can go
// on another pip. Which is exactly the same thing. They will say 7 days again. If somehow you get on a third one, they
// just fire you."
//   none --job security falls to PLAN_AT--> called --her call--> on --three days on, her second call--> 40? probation : fired
//   probation --the end of a day at PLAN_AT or under--> fired;  --the end of its last day--> none
//   none --PLAN_AT a third time--> called --her call, a short one--> fired
//   any --job security 0--> fired, on the spot
// This file is the file itself: when it starts, its calls, its goals. What it does to job security, and the firings, are
// job/index.ts's.
import type { GameState, GoalKind, ImprovementPlan, JobCause, PlanGoal, SummaryLine, Tally } from '../../types'
import { emit, fmtClock, isWorkHours, weekdayOf } from '../../util'
import { addTo, findingsOf, shareOnRecord } from './record'
import type { Change } from './record'
import { JOB_TUNING } from './tuning'

const P = JOB_TUNING.plan

/** Job security at which HR calls: your boss's last rung. The fall that gets there stops there. */
export const PLAN_AT = JOB_TUNING.boss.rungs.find((r) => r.kind === 'pip')!.at

/** Whether the second meeting goes well, by the number on the screen: 39.6 reads 40, and is. */
export const passesReview = (s: GameState): boolean => Math.round(s.job.security) >= P.pass

/** HR waits on Conferral. Until you call in job security cannot fall ("You can pause further declines until that starts"). */
export const hrWaits = (s: GameState): boolean => s.job.plan?.stage === 'called'

/** Whether HR has a plan left to give in this run. */
export const plansLeft = (s: GameState): boolean => s.job.boss.pips < P.count

export function callPlan(s: GameState): void {
  const nth = (s.job.boss.pips += 1)
  s.job.plan = { nth, stage: 'called', day: s.clock.day, since: null, until: null, findings: [], goals: [] }
  emit(s, { type: 'planCalled', nth })
}

// ---------- her calls ----------

/** The second meeting: exactly three days after the first. Null before the first, and after the second. */
export function reviewAt(plan: ImprovementPlan): { day: number; minute: number } | null {
  return plan.stage === 'on' && plan.since ? { day: plan.since.day + P.reviewDays, minute: plan.since.minute } : null
}

/** What HR has to say to you now: her first call for as long as she waits, her second from its minute on. */
export function hrCall(s: GameState): 'plan' | 'review' | 'third' | null {
  const plan = s.job.plan
  if (!plan) return null
  if (plan.stage === 'called') return plan.nth > P.count ? 'third' : 'plan'
  const at = reviewAt(plan)
  return at && (s.clock.day > at.day || (s.clock.day === at.day && s.clock.minute >= at.minute)) ? 'review' : null
}

/** The call starts, if she has one for you. The day stands still from here (core.ts). */
export function callIn(s: GameState): void {
  const about = hrCall(s)
  const plan = s.job.plan
  if (!about || !plan || s.job.call) return
  if (about === 'plan') {
    plan.findings = findingsOf(s)
    plan.goals = goalsFor(s, plan)
  }
  s.job.call = { who: 'hr', about }
  emit(s, { type: 'callStarted', who: 'hr' })
}

/** The first call is over: the goals count from this minute, and the second meeting is in the calendar. */
export function planStarts(s: GameState, plan: ImprovementPlan): void {
  plan.stage = 'on'
  plan.since = { day: s.clock.day, minute: s.clock.minute }
}

/**
 * You passed: a week of it, and she looks at the end of each day, tonight's first. (user, 2026-12-22) "The three goals end
 * once the pip is over. ... Whatever your score is on the goal, that's just what you keep."
 */
export function probationStarts(s: GameState, plan: ImprovementPlan): void {
  plan.stage = 'probation'
  plan.goals = []
  plan.until = s.clock.day + P.probationDays - 1
}

// ---------- the goals ----------

/** Too long into the workday without a look at the work laptop. */
export const goneFromWork = (s: GameState): boolean => isWorkHours(s) && s.work.awaySec > P.goneSec

/** What is left undone, against what is done wrong. */
const LEFT_UNDONE: ReadonlySet<JobCause> = new Set(['away', 'mail', 'chat', 'meetings', 'systems'])

/**
 * What the file spares you: a bad night, on probation too. And up to her second meeting, for as long as you keep looking
 * in at work, what one of its goals measures and everything you leave undone, asked for or not. Three in four is enough,
 * so the fourth takes nothing. Gone from the work laptop for longer than JOB_TUNING.plan.goneSec of the workday, it costs
 * what it always did, all the way down: (user, 2026-12-22) "If you do drop to zero before the second meeting, you're
 * immediately fired."
 */
export function covers(s: GameState, cause: JobCause): boolean {
  const plan = s.job.plan
  if (!plan || plan.stage === 'called') return false
  if (cause === 'review') return true
  if (plan.stage === 'probation') return false
  return !goneFromWork(s) && (LEFT_UNDONE.has(cause) || plan.goals.some((g) => g.kind === cause))
}

const isGoal = (cause: string): cause is GoalKind => cause in P.enough
/**
 * What she asks for: (user, 2026-12-22) "they should set achievable goals where you don't have to be on your work computer
 * constantly." Chat and the alarms want somebody there, so she asks for those only of somebody whose biggest slice it is.
 */
const ANYBODY: readonly GoalKind[] = ['away', 'mail', 'meetings', 'mistakes']

/** What she asks for: what cost the most first, of what you can do something about. */
function goalsFor(s: GameState, { findings }: ImprovementPlan): PlanGoal[] {
  // Showing as Away is nothing to change with the jiggler on, unless that is what cost you.
  const rest = ANYBODY.filter((k) => k !== 'away' || !s.mods.autoPresence)
  const named = findings.map((f) => f.cause).filter(isGoal).filter((k, i) => i === 0 || ANYBODY.includes(k))
  const kinds = new Set([...named, ...rest])
  return [...kinds].slice(0, P.goals).map((kind) => ({ kind, before: shareOnRecord(s, kind), went: { ok: 0, all: 0 }, early: true, onTrack: false, texted: [] }))
}

/** Three in four or better. */
const isEnough = ({ ok, all }: Tally): boolean => ok >= P.need * all

/** You show as Away, and another hour of it puts this goal off track. */
export const awayTakesGoal = (s: GameState, { kind, went, onTrack }: PlanGoal): boolean =>
  kind === 'away' && onTrack && s.work.presence === 'away' && !isEnough({ ok: went.ok, all: went.all + 60 })

/** What landed before her call is not hers to count: only mail waits long enough for that to matter. */
export function countsSince(s: GameState, waited: number): boolean {
  const since = s.job.plan?.since
  return !since || s.clock.day > since.day || s.clock.minute - waited >= since.minute
}

/** One more thing on the goal it is about. */
export function countGoal(s: GameState, c: Change): void {
  const plan = s.job.plan
  const g = plan?.stage === 'on' ? plan.goals.find((x) => x.kind === c.kind) : undefined
  if (g) addTo(g.went, c)
}

/**
 * Looks at every goal: (user, 2026-12-22) "After your first day it assesses if you're on track or off track." Returns the
 * ones that came on track or fell off it.
 */
export function judgeGoals(s: GameState): PlanGoal[] {
  const plan = s.job.plan
  if (plan?.stage !== 'on') return []
  const firstDay = s.clock.day === plan.since!.day && isWorkHours(s)
  return plan.goals.filter((g) => {
    const was = g.onTrack
    g.early = firstDay || g.went.all < P.enough[g.kind]
    g.onTrack = !g.early && isEnough(g.went)
    return g.onTrack !== was
  })
}

/** The night's line about the file: how the goals stand, and when she looks. */
export function planNotes(s: GameState): SummaryLine[] {
  const plan = s.job.plan
  if (!plan) return []
  if (plan.stage === 'called') return [{ label: plan.nth > P.count ? 'HR wants a word' : 'Put on a performance improvement plan', tone: 'bad' }]
  const at = reviewAt(plan)
  if (!at) return [{ label: `On probation through ${weekdayOf(plan.until!)}. Every day has to end above ${PLAN_AT}`, tone: 'neutral' }]
  const good = plan.goals.filter((g) => g.onTrack).length
  const how = `${good} of ${plan.goals.length} on track`
  return [{ label: `Improvement plan: ${how}. HR looks on ${weekdayOf(at.day)}, ${fmtClock(at.minute)}`, tone: good === plan.goals.length ? 'good' : good === 0 ? 'bad' : 'neutral' }]
}
