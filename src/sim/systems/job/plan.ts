// The performance improvement plan (job.plan). (user, 2026-12-22) "they have a compressed time frame to make discrete
// changes and then it boosts them if they succeed. To survive the pip they actually have to get their work performance
// up from 20 to 40. ... It absolutely should force a restart and this is also, I think, good gameplay matching reality."
//   none --job security falls to PLAN_AT--> called --the call--> on --back at PASS_AT--> none
//                                             |                   |--5 PM on dueDay--> fired
//                                             '--back at PASS_AT--> none
// This file is the plan itself: when it starts, its call, its changes. What it does to job security, and the firings,
// are job/index.ts's.
import type { Finding, GameEvent, GameState, GoalKind, ImprovementPlan, PlanGoal } from '../../types'
import { SIM_MIN_PER_SEC } from '../../types'
import { emit, isWorkHours } from '../../util'
import { findingsOf } from './causes'
import { JOB_TUNING } from './tuning'

const P = JOB_TUNING.plan

/** Job security at which HR calls: your boss's last rung. The fall that gets there stops there. */
export const PLAN_AT = JOB_TUNING.boss.rungs.find((r) => r.kind === 'pip')!.at

/** Out of the plan, by the number on the screen: 39.6 reads 40, and is. */
export const passesPlan = (security: number): boolean => Math.round(security) >= JOB_TUNING.boss.offPip

/** HR waits on Conferral. Until you call in job security cannot fall ("You can pause further declines until that starts"). */
export const hrWaits = (s: GameState): boolean => s.job.plan?.stage === 'called'

/** Whether HR has a plan left to give in this run. */
export const plansLeft = (s: GameState): boolean => s.job.boss.pips < P.days.length

export function callPlan(s: GameState): void {
  const nth = (s.job.boss.pips += 1)
  const day = s.clock.day
  s.job.plan = { nth, stage: 'called', day, dueDay: day + P.days[Math.min(nth, P.days.length) - 1]!, findings: [], goals: [] }
  emit(s, { type: 'planCalled', nth })
}

// ---------- the call ----------

/** You call in to HR, who has her findings and the changes she wants ready. The day stands still from here (core.ts). */
export function callIn(s: GameState): void {
  const plan = s.job.plan
  if (!plan || plan.stage !== 'called' || s.job.call) return
  plan.findings = findingsOf(s)
  plan.goals = goalsFor(s, plan.findings)
  s.job.call = { who: 'hr' }
  emit(s, { type: 'callStarted', who: 'hr' })
}

/** Somebody hangs up. After HR's call the plan is on. */
export function hangUp(s: GameState): void {
  const call = s.job.call
  if (!call) return
  s.job.call = null
  if (call.who === 'hr' && s.job.plan) s.job.plan.stage = 'on'
  emit(s, { type: 'callEnded', who: call.who })
}

// ---------- the changes ----------

const isGoal = (cause: string): cause is GoalKind => cause in P.need
/** What she asks for when the findings name too few things you can change. */
const ANYBODY: readonly GoalKind[] = ['away', 'mail', 'chat', 'meetings']

/** The changes she asks for: what cost the most first, of what you can do something about. */
function goalsFor(s: GameState, findings: readonly Finding[]): PlanGoal[] {
  // Showing as Away is nothing to change with the jiggler on, unless that is what cost you.
  const rest = ANYBODY.filter((k) => k !== 'away' || !s.mods.autoPresence)
  const kinds = new Set([...findings.map((f) => f.cause).filter(isGoal), ...rest])
  return [...kinds].slice(0, P.changes).map((kind) => ({ kind, done: 0, need: P.need[kind], met: false }))
}

/** The changes still to make while the plan is on. */
function open(plan: ImprovementPlan | null): PlanGoal[] {
  return plan?.stage === 'on' ? plan.goals.filter((g) => !g.met) : []
}

/**
 * What an event does for a change: one more towards it, start over (the ones that ask for things in a row), or nothing.
 * Only what you did yourself counts: not your deputy, the auto-reply or the notetaker.
 */
function counts(s: GameState, kind: GoalKind, ev: GameEvent): 1 | 'over' | 0 {
  const mailRight = ev.type === 'emailHandled' && ev.by === 'you' && ev.result === 'right'
  const chatRight = ev.type === 'pingHandled' && ev.good && !ev.auto
  switch (kind) {
    case 'away':
      return 0 // time, not things: tickAtDesk
    case 'mail':
      return mailRight ? 1 : 0
    case 'chat':
      return chatRight ? 1 : 0
    case 'meetings':
      if (ev.type === 'meetingSkipped' || ev.type === 'calloutMissed') return 'over'
      return ev.type === 'meetingOver' && !s.work.meetings.find((m) => m.id === ev.meetingId)?.silent ? 1 : 0
    case 'mistakes':
      if ((ev.type === 'emailHandled' && ev.by === 'you' && ev.result === 'wrong') || (ev.type === 'pingHandled' && !ev.good)) return 'over'
      return mailRight || chatRight ? 1 : 0
    case 'systems': // a probe stopped, not a fallen system isolated
      return ev.type === 'nodeContained' && s.incident.nodes.find((n) => n.id === ev.nodeId)?.state === 'ok' ? 1 : 0
  }
}

/** Move the changes on by an event. Returns the ones it finished. */
export function changesMade(s: GameState, ev: GameEvent): PlanGoal[] {
  return open(s.job.plan).filter((g) => {
    const n = counts(s, g.kind, ev)
    if (n !== 0) g.done = n === 'over' ? 0 : g.done + n
    return finish(g)
  })
}

/** Work hours at your desk, in a row: showing as Away starts them over. Returns the change it finished, if it did. */
export function tickAtDesk(s: GameState, dt: number): PlanGoal[] {
  if (!isWorkHours(s)) return []
  return open(s.job.plan).filter((g) => {
    if (g.kind !== 'away') return false
    g.done = s.work.presence === 'away' ? 0 : g.done + dt * SIM_MIN_PER_SEC
    return finish(g)
  })
}

function finish(g: PlanGoal): boolean {
  if (g.done < g.need - 1e-6) return false
  g.done = g.need
  g.met = true
  return true
}
