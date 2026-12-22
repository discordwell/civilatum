// What is said on a call and what is on HR's slides while it is said, from the state: her first meeting (how it has gone,
// and what she needs), her second (is the bar up there?), the third time, and your boss ringing your phone. The words are
// in content/hr.ts. Pure.
import { BOSS_CALL, CAUSES, DECK, GOALS, PLAN_CALL, QUESTIONS, REVIEW_CALL, THIRD_CALL, THIRD_TIME_QUESTION, spoken } from '../../content/hr'
import type { CallFacts, Met, PlanCallWords } from '../../content/hr'
import { JOB_TUNING, PLAN_AT, otherPoints, passesReview, reviewAt, shareOf } from '../../sim/systems/job'
import { pickQuiet } from '../../sim/rng'
import type { Finding, GameState, GoalKind, ImprovementPlan, JobCause, PlanGoal } from '../../sim/types'
import { fmtClock, weekdayOf } from '../../sim/util'

const P = JOB_TUNING.plan

export type Speaker = 'hr' | 'boss'
export type SlideName = keyof typeof DECK.titles
export interface CallLine {
  who: Speaker
  text: string
  slide: SlideName | null // what she is sharing while it is said, or her face
  /** The thing on the slide it is about: a bar, a slice, a row. The chart's bars come one by one, up to this one. */
  at: number | null
  hold?: number // ms before you can go on: the bar that says whether you are fired goes up in it
}
/** A bar of her chart. It has no number on it (user, 2026-12-22: "You don't say the numbers, 80 and 20"). */
export interface Bar {
  level: number // 0..1 of the chart's height
  tone: 'then' | 'now' | 'ask' | 'today' // green, red, yellow (user, 2026-12-22), and today's, which is whichever it reaches
  label: string
  when: string // "Monday"
}
/** A slice of her pie, biggest first, Other last. No number on it either. */
export interface Slice { label: string; share: number; other: boolean }
/** (user, 2026-12-22) "they can say the percentages that you get and that you need." */
export interface GoalRow {
  kind: GoalKind
  ask: string
  you: number | null // percent; null: nothing to go by
  need: number // percent
  met: boolean | null // at the second meeting
}
export interface Question { ask: string; answer: string }
export interface CallScript {
  who: Speaker // who called: HR's video conference, or your boss on the phone
  about: 'plan' | 'review' | 'third' | 'phone'
  nth: number // which plan of the run; 0 on the phone
  lines: CallLine[] // in order
  terms: number | null // the line the skip button goes to: what she needs, or the bar. Null: nothing to skip to
  questions: Question[] // to put in the chat after the last line, any of them, in any order; none but at her first meeting
  close: CallLine
  bars: Bar[]
  slices: Slice[]
  goals: GoalRow[]
  review: { day: string; time: string } | null // the second meeting, as her calendar slide has it
  passed: boolean | null // at the second meeting
}

const percent = (share: number | null): number | null => (share === null ? null : Math.floor(share * 100 + 1e-9))

/** The share of a goal so far as the plan's sheet and note show it: whole percent, rounded down, so 75 is on track. */
export const goalNow = (g: PlanGoal): number | null => percent(shareOf(g.went))
export const goalNeed = percent(P.need)!
/** Whether it is too early to say: her first day is not over, or there is not enough of it yet. */
export const tooEarly = (g: PlanGoal): boolean => g.early

/** "nine", "2:05": a time of the work day as people say it. */
function timeOf(minute: number): string {
  const h = Math.floor(minute / 60) % 12 || 12
  const m = Math.floor(minute % 60)
  return m === 0 ? spoken(h) : `${h}:${String(m).padStart(2, '0')}`
}
const dayAndTime = (at: { day: number; minute: number }): { day: string; time: string } => ({ day: weekdayOf(at.day), time: timeOf(at.minute) })

/** When a day was, seen from today: "this morning", "yesterday morning", "on Monday", "nine days ago". */
function agoOf(s: GameState, day: number): string {
  const n = s.clock.day - day
  if (n <= 0) return 'this morning'
  if (n === 1) return 'yesterday morning'
  return n < 7 ? `on ${weekdayOf(day)}` : `${spoken(n)} days ago`
}

/** Since when her record has it: "yesterday", "since Monday". */
function whenOf(s: GameState, cause: JobCause): string {
  const days = s.job.record.filter((d) => d.lost[cause]).map((d) => d.day)
  const first = days[0] ?? s.clock.day
  if (first === s.clock.day) return 'today'
  const name = first === s.clock.day - 1 ? 'yesterday' : weekdayOf(first)
  return days.length === 1 && name === 'yesterday' ? name : `since ${name}`
}

function factsOf(s: GameState, plan: ImprovementPlan): CallFacts {
  const at = reviewAt(plan) ?? { day: s.clock.day + P.reviewDays, minute: s.clock.minute }
  const { day, time } = dayAndTime(at)
  const topic = (g: PlanGoal | undefined): string | null => (g ? GOALS[g.kind].topic : null)
  return {
    ago: agoOf(s, s.job.from.day),
    review: `${day} at ${time}`,
    reviewDay: day,
    between: weekdayOf(at.day - 1),
    goals: plan.goals.length,
    days: P.reviewDays,
    probation: P.probationDays,
    met: topic(plan.goals.find((g) => g.onTrack)),
    unmet: topic(plan.goals.find((g) => !g.onTrack)),
  }
}

/** Collects lines: `say` for HR, `boss` for Harriet's one. */
function talk(): { lines: CallLine[]; say: (text: string, slide?: SlideName | null, at?: number | null, hold?: number) => void; boss: (text: string, slide: SlideName | null, at?: number | null) => void } {
  const lines: CallLine[] = []
  return {
    lines,
    say: (text, slide = null, at = null, hold) => void lines.push({ who: 'hr', text, slide, at, ...(hold ? { hold } : {}) }),
    boss: (text, slide, at = null) => void lines.push({ who: 'boss', text, slide, at }),
  }
}
const last = (text: string, slide: SlideName | null = null): CallLine => ({ who: 'hr', text, slide, at: null })

function planScript(s: GameState, plan: ImprovementPlan): CallScript {
  const words: PlanCallWords = PLAN_CALL[plan.nth > 1 ? 1 : 0]
  const f = factsOf(s, plan)
  const { lines, say } = talk()
  const slices = slicesOf(s, plan.findings)

  say(pickQuiet(s, words.open, plan.day))
  say(words.title, 'title')
  say(words.then(f), 'chart', 0)
  say(words.now, 'chart', 1)
  if (words.normally) say(words.normally, 'chart', 1)
  say(words.ask(f), 'chart', 2)
  plan.findings.forEach(({ cause, count, example }, i) => {
    const { main, also } = CAUSES[cause]
    const facts = { count, when: whenOf(s, cause), example }
    for (const line of i === 0 ? [main[0](facts), main[1]] : [also(facts)]) say(line, 'pie', i)
  })
  const other = slices.findIndex((x) => x.other)
  if (other >= 0 && words.other) say(pickQuiet(s, words.other, plan.day + 1), 'pie', other)
  const terms = lines.length
  say(words.goals(f), 'goals')
  say(words.enough, 'goals')
  say(words.whileYouDo, 'goals', 0)
  say(words.next(f), 'next')
  if (plan.nth > 1) say(words.question(f), 'next')
  else say(words.question(f), 'chart', 2)
  const { slide, at: bar } = lines.at(-1)!
  lines.push({ who: 'boss', text: pickQuiet(s, words.boss(f), plan.day), slide, at: bar })
  say(words.questions, slide, bar)

  const mine = plan.findings.flatMap((x) => QUESTIONS.filter((q) => q.about === x.cause))
  const anybody = QUESTIONS.filter((q) => q.about === null)
  const asked = plan.nth > 1 ? [...mine.slice(0, 1), THIRD_TIME_QUESTION, ...anybody] : [...mine.slice(0, 2), ...anybody]
  const at = reviewAt(plan) ?? { day: s.clock.day + P.reviewDays, minute: s.clock.minute }
  return {
    who: 'hr',
    about: 'plan',
    nth: plan.nth,
    lines,
    terms,
    questions: asked.slice(0, 3).map((q) => ({ ask: q.ask, answer: q.answer(f) })),
    close: last(words.close),
    bars: [
      { level: s.job.from.security / 100, tone: 'then', label: DECK.bars.then, when: weekdayOf(s.job.from.day) },
      { level: s.job.security / 100, tone: 'now', label: DECK.bars.now, when: 'Today' },
      { level: P.pass / 100, tone: 'ask', label: DECK.bars.ask, when: f.reviewDay },
    ],
    slices,
    goals: plan.goals.map((g) => ({ kind: g.kind, ask: GOALS[g.kind].ask, you: percent(g.before), need: goalNeed, met: null })),
    review: dayAndTime(at),
    passed: null,
  }
}

function slicesOf(s: GameState, findings: readonly Finding[]): Slice[] {
  const other = otherPoints(s, findings)
  const total = findings.reduce((sum, x) => sum + x.points, other)
  if (total <= 0) return [{ label: DECK.other, share: 1, other: true }]
  const named = findings.map((x) => ({ label: CAUSES[x.cause].slice, share: x.points / total, other: false }))
  return other > 0 ? [...named, { label: DECK.other, share: other / total, other: true }] : named
}

/** How long the last bar takes to go up, and to be looked at: you wait for it. */
const TODAY_HOLD_MS = 3200

function reviewScript(s: GameState, plan: ImprovementPlan): CallScript {
  const W = REVIEW_CALL
  const f = factsOf(s, plan)
  const { lines, say, boss } = talk()
  const passed = passesReview(s)
  const on = plan.goals.filter((g) => g.onTrack).length
  const met: Met = on === plan.goals.length ? 'all' : on > 0 ? 'some' : 'none'
  say(pickQuiet(s, W.open(f), plan.day))
  say(W.before, 'chart', 0)
  say(W.ask, 'chart', 1)
  const terms = lines.length
  say(W.today, 'chart', 2, TODAY_HOLD_MS)
  say((passed ? W.passed : W.failed)[met](f), 'results')
  if (passed) {
    say(W.staying(f), 'results')
    say(W.line, 'chart', 0)
    boss(pickQuiet(s, W.bossPassed, plan.day), 'chart', 0)
  } else {
    say(W.fired)
    boss(pickQuiet(s, W.bossFailed, plan.day), null)
  }
  return {
    who: 'hr',
    about: 'review',
    nth: plan.nth,
    lines,
    terms,
    questions: [],
    close: last(passed ? W.closePassed : W.closeFailed),
    bars: [
      { level: PLAN_AT / 100, tone: 'now', label: DECK.bars.before, when: weekdayOf(plan.since?.day ?? plan.day) },
      { level: P.pass / 100, tone: 'ask', label: DECK.bars.asked, when: f.reviewDay },
      { level: s.job.security / 100, tone: 'today', label: DECK.bars.today, when: 'Today' },
    ],
    slices: [],
    goals: plan.goals.map((g) => ({ kind: g.kind, ask: GOALS[g.kind].ask, you: goalNow(g), need: goalNeed, met: g.onTrack })),
    review: null,
    passed,
  }
}

function thirdScript(s: GameState, plan: ImprovementPlan): CallScript {
  const W = THIRD_CALL
  const { lines, say, boss } = talk()
  say(W.open)
  say(W.slides, 'thanks')
  say(W.lie, 'thanks')
  say(W.truth, 'thanks')
  boss(pickQuiet(s, W.boss, plan.day), 'thanks')
  return { who: 'hr', about: 'third', nth: plan.nth, lines, terms: null, questions: [], close: last(W.close, 'thanks'), bars: [], slices: [], goals: [], review: null, passed: null }
}

export function bossScript(s: GameState, f: Finding): CallScript {
  const line = (text: string): CallLine => ({ who: 'boss', text, slide: null, at: null })
  const [seen, wants] = CAUSES[f.cause].boss
  return {
    who: 'boss',
    about: 'phone',
    nth: 0,
    lines: [BOSS_CALL.open, seen({ count: f.count, when: 'today' }), wants].map(line),
    terms: null,
    questions: [],
    close: line(pickQuiet(s, BOSS_CALL.close, s.clock.day)),
    bars: [],
    slices: [],
    goals: [],
    review: null,
    passed: null,
  }
}

/** The call you are on, if any. */
export function scriptOf(s: GameState): CallScript | null {
  const { call, plan } = s.job
  if (!call) return null
  if (call.who === 'boss') return bossScript(s, call.finding)
  if (!plan) return null
  return call.about === 'plan' ? planScript(s, plan) : call.about === 'review' ? reviewScript(s, plan) : thirdScript(s, plan)
}

/** When HR looks next, as the plan's sheet has it: "Friday, 9:00 AM", or the last day of probation: "Thursday". */
export function looksOn(plan: ImprovementPlan): string | null {
  const at = reviewAt(plan)
  if (at) return `${weekdayOf(at.day)}, ${fmtClock(at.minute)}`
  return plan.until === null ? null : weekdayOf(plan.until)
}
