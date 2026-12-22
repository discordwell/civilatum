// What is said on a call, from the state: the improvement plan's video conference (HR reads out what took your job
// security in this run and what she wants changed) and your boss ringing your phone. The words are in content/hr.ts;
// the numbers in them are the rules' own, in in-game time, so a changed rule changes what they say. Pure.
import { BOSS_CALL, CAUSES, GOALS, HR_CALL, QUESTIONS, spoken } from '../../content/hr'
import type { CauseFacts, PlanFacts } from '../../content/hr'
import { INCIDENT_TUNING } from '../../sim/systems/incident'
import { JOB_TUNING } from '../../sim/systems/job'
import { WORK } from '../../sim/systems/work'
import { pickQuiet } from '../../sim/rng'
import { SIM_MIN_PER_SEC } from '../../sim/types'
import type { Finding, GameState, GoalKind, ImprovementPlan, JobCause } from '../../sim/types'
import { weekdayOf } from '../work/Chrome'

export type Speaker = 'hr' | 'boss'
/** What Patrice shares on her screen while a line is said: the causes with their points, the plan, or nothing. */
export type Slide = 'causes' | 'plan' | null
export interface CallLine {
  who: Speaker
  text: string
  slide: Slide
  at: number | null // the row of the slide it is about
}
export interface CauseRow { cause: JobCause; label: string; points: number }
export interface GoalRow { kind: GoalKind; ask: string; points: number }
export interface Question { ask: string; answer: string }
export interface CallScript {
  who: Speaker // who called: HR's video conference, or your boss on the phone
  nth: number // which plan of the run; 0 on the phone
  lines: CallLine[] // in order. HR's last one asks for questions
  questions: Question[] // to put in the chat, any of them, in any order; none on the phone
  close: CallLine
  causes: CauseRow[] // worst first
  goals: GoalRow[]
  start: number
  now: number
  pass: number
  due: string // "Thursday"
}

const WORK_HOUR_SEC = 60 / SIM_MIN_PER_SEC

function factsOf(s: GameState, f: Finding): CauseFacts {
  const [late, prompt] = WORK.email.right
  const clocks = Object.values(WORK.email.secByUrgency).map((sec) => sec * s.mods.emailTimeMult * SIM_MIN_PER_SEC)
  return {
    points: f.points,
    count: f.count,
    graceMin: s.mods.awayGraceSec * SIM_MIN_PER_SEC,
    hourOfAway: (WORK.presence.awayDrainPerSec * WORK_HOUR_SEC) / ((late + prompt) / 2),
    warningMin: INCIDENT_TUNING.probeWindowSec * SIM_MIN_PER_SEC,
    mailMin: [Math.min(...clocks), Math.max(...clocks)],
  }
}

/** The day a plan is due, as HR says it. */
export function dueDay(plan: ImprovementPlan): string {
  return weekdayOf(plan.dueDay)
}

/** One change on the plan, as HR wrote it down. */
export function askOf(kind: GoalKind, need: number): string {
  return GOALS[kind].ask(need)
}

export function hrScript(s: GameState, plan: ImprovementPlan): CallScript {
  const words = HR_CALL[plan.nth > 1 ? 1 : 0]
  const [late, prompt] = WORK.email.right
  const facts: PlanFacts = {
    start: JOB_TUNING.startSecurity,
    now: Math.round(s.job.security),
    pass: JOB_TUNING.boss.offPip,
    changes: plan.goals.length,
    boost: JOB_TUNING.plan.boost,
    early: prompt / late,
    due: dueDay(plan),
  }
  const lines: CallLine[] = []
  const hr = (text: string, slide: Slide = null, at: number | null = null) => void lines.push({ who: 'hr', text, slide, at })
  hr(pickQuiet(s, words.open, plan.day))
  hr(words.frame)
  hr(words.share(facts), 'causes')
  plan.findings.forEach((f, i) => {
    const w = CAUSES[f.cause]
    const about = factsOf(s, f)
    for (const say of i === 0 ? w.main : [w.also]) hr(say(about), 'causes', i)
  })
  hr(words.helps(facts), 'causes')
  hr(words.changes(facts), 'plan')
  if (plan.goals.length > 1) hr(words.first, 'plan', 0)
  hr(words.due(facts), 'plan')
  hr(words.stakes, 'plan')
  lines.push({ who: 'boss', text: pickQuiet(s, words.harriet, plan.day), slide: 'plan', at: null })
  hr(words.questions, 'plan')
  // One question about each cause she read out, then the ones anybody would ask, three in all.
  const byCause = plan.findings.flatMap((f) => QUESTIONS.filter((q) => q.about === f.cause).map((q) => ({ q, f })))
  const anybody = QUESTIONS.filter((q) => q.about === null).map((q) => ({ q, f: plan.findings[0]! }))
  const questions = [...byCause.slice(0, 2), ...anybody].slice(0, 3).map(({ q, f }) => ({ ask: q.ask, answer: q.answer(factsOf(s, f)) }))
  return {
    who: 'hr',
    nth: plan.nth,
    lines,
    questions,
    close: { who: 'hr', text: words.close, slide: null, at: null },
    causes: plan.findings.map((f) => ({ cause: f.cause, label: CAUSES[f.cause].label, points: Math.round(f.points) })),
    goals: plan.goals.map((g) => ({ kind: g.kind, ask: askOf(g.kind, g.need), points: JOB_TUNING.plan.boost })),
    start: facts.start,
    now: facts.now,
    pass: facts.pass,
    due: facts.due,
  }
}

export function bossScript(s: GameState, f: Finding): CallScript {
  const about = factsOf(s, f)
  const line = (text: string): CallLine => ({ who: 'boss', text, slide: null, at: null })
  return {
    who: 'boss',
    nth: 0,
    lines: [BOSS_CALL.open, ...CAUSES[f.cause].boss.map((say) => say(about))].map(line),
    questions: [],
    close: line(pickQuiet(s, BOSS_CALL.close, s.clock.day)),
    causes: [],
    goals: [],
    start: JOB_TUNING.startSecurity,
    now: Math.round(s.job.security),
    pass: JOB_TUNING.boss.offPip,
    due: '',
  }
}

/** The call you are on, if any. */
export function scriptOf(s: GameState): CallScript | null {
  const call = s.job.call
  if (!call) return null
  if (call.who === 'boss') return bossScript(s, call.finding)
  return s.job.plan ? hrScript(s, s.job.plan) : null
}

/** "2 h 10 min" of a goal counted in in-game minutes, "3" of one that counts things. */
export function progressOf(kind: GoalKind, n: number): string {
  if (kind !== 'away') return spokenDigits(n)
  const h = Math.floor(n / 60)
  const m = Math.floor(n % 60)
  return h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`
}
const spokenDigits = (n: number): string => String(Math.floor(n))
export { spoken }
