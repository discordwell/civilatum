// (user, 2026-11-29) "so let's make the threats less of an unmistakeable thing. When I got fired it was a fucking
// surprise, so it gets to be a bit of a surprise for the player as well. They get a text message from their boss at
// every threshold, with the final one being a notification that they've been put on a performance improvement plan."
// Your boss reads job security as it moves and texts your phone: once for each rung it falls to or through, the last
// rung being the performance improvement plan (job/plan.ts), whose text says HR is waiting for your call. The phone
// (ui/shell/BossText) shows each text a few seconds wherever you are, and keeps the history.
// (user, 2026-12-22) "If you're on a rapidly decreasing trajectory, I even think it would be fine to have a call from
// your manager or from somebody where they're like, 'Hey what's going on?'" When it falls fast she rings instead.
import { BOSS, BOSS_TEXTS } from '../../../content/boss'
import { CAUSES, GOALS, PLAN_GONE, PLAN_LOW, PROBATION_LOW } from '../../../content/hr'
import type { BossState, BossText, BossTextKind, Finding, GameState, ImprovementPlan, PlanGoal, SummaryLine } from '../../types'
import { pickQuiet } from '../../rng'
import { emit } from '../../util'
import { goneFromWork } from './plan'
import { tipCause, worstOf } from './record'
import { JOB_TUNING } from './tuning'

const B = JOB_TUNING.boss
const CALL = JOB_TUNING.bossCall
const RUNGS = B.rungs
const LAST = RUNGS.length - 1 // the plan's rung
const PLAN_AT = RUNGS[LAST]!.at

export function freshBoss(): BossState {
  return { rung: 0, pips: 0, lately: [], calls: [], texts: [] }
}

/** Where security must climb back to before the rung at `index`, one above the plan's, can text again. */
const rearmAt = (index: number): number => RUNGS[index]!.at + B.rearm

/**
 * Each rung security falls to or through texts once, in order down. A big loss that passes several rungs texts each of
 * them, one at a time: in the day the next waits B.spacingSec after the last, so each shows on the phone on its own
 * (ui/shell/BossText). A plan does not wait: every text she still owed comes with the plan's, which is the one that
 * shows. Climbing back past a rung's rearm level lets it text again, in silence. While a plan is on she leaves you to
 * HR; on probation the rungs above the line are hers again. Runs each tick of the day (job tick), and once at night
 * after the review (`night`), when the texts come all together: the night's summary quotes them, and a plan the review
 * brings is that night's.
 */
export function bossReads(s: GameState, night = false): void {
  const b = s.job.boss
  const sec = s.job.security
  const { plan } = s.job
  if (plan?.stage === 'called') {
    while (b.rung <= LAST) sendText(s, RUNGS[b.rung++]!.kind)
    return
  }
  if (plan && !night) {
    sendWarnings(s, plan.stage)
    sendGoalTexts(s, plan.goals)
  }
  if (plan?.stage === 'on') return
  b.rung = Math.min(b.rung, LAST)
  while (b.rung < LAST && sec <= RUNGS[b.rung]!.at) {
    if (!night && calledOn(s)) return // somebody is waiting for your answer: she can wait too
    const worst = night || plan ? null : fallingFast(s)
    if (worst) return ring(s, worst)
    if (!night && justTexted(s)) return
    sendText(s, RUNGS[b.rung++]!.kind)
  }
  while (b.rung > 0 && sec >= rearmAt(b.rung - 1)) b.rung -= 1
}

/** The last text came today less than B.spacingSec ago: the next one waits, so two never share the screen. */
function justTexted(s: GameState): boolean {
  const t = s.job.boss.texts.at(-1)
  return !!t && t.day === s.clock.day && s.clock.elapsedSec - t.sec < B.spacingSec
}

/** One text from your boss: a line of its kind, the `again` lines once you have been on a plan before. */
function sendText(s: GameState, kind: keyof typeof BOSS_TEXTS): void {
  const b = s.job.boss
  const before = s.job.plan || kind === 'offPip' ? b.pips - 1 : b.pips // plans before the one it is about
  const { first, again, third } = BOSS_TEXTS[kind]
  // The run's dice pick the words without moving: a text changes nothing else that happens (the same game, same day).
  deliver(s, kind, pickQuiet(s, before > 1 && third ? third : before > 0 ? again : first, s.nextId))
}

/** A letter from Congress is in your inbox, and she tells you wherever you are. `by`: "by 2:15 PM", "first thing tomorrow". */
export function bossTellsOfLetter(s: GameState, by: string): void {
  const { first, again } = BOSS_TEXTS.letter
  deliver(s, 'letter', pickQuiet(s, s.job.today.letters > 1 || s.job.boss.pips > 0 ? again : first, s.nextId).replace('{by}', by))
}

/** Your phone's own calendar, while you are not at the work laptop to see the other one. Once a meeting, and never on top of her. */
export function calendarReminds(s: GameState, text: string): void {
  const last = s.job.boss.texts.find((t) => t.kind === 'calendar')
  if ((last?.text === text && last.day === s.clock.day) || justTexted(s)) return
  s.job.boss.texts = s.job.boss.texts.filter((t) => t !== last)
  deliver(s, 'calendar', text)
}

/** It is late, and she asks after it: the day it falls due, and every morning after. */
export function bossWantsLetter(s: GameState): void {
  sendText(s, 'letterLate')
}

/** HR texts the first time a goal comes on track, and the first time it falls off after that: one at a time, while it is so. */
function sendGoalTexts(s: GameState, goals: PlanGoal[]): void {
  for (const g of goals) {
    if (justTexted(s)) return
    const about = g.onTrack ? 'on' : 'off'
    if (g.texted.includes(about) || (about === 'off' && !g.texted.includes('on'))) continue
    g.texted.push(about)
    deliver(s, 'hr', GOALS[g.kind][about])
  }
}

/** HR warns you, each once a day, while there is still something to do about it. */
function sendWarnings(s: GameState, stage: ImprovementPlan['stage']): void {
  const warn = (kind: 'low' | 'gone', lines: readonly string[]) => {
    if (justTexted(s) || s.job.boss.texts.some((t) => t.kind === kind && t.day === s.clock.day)) return
    deliver(s, kind, pickQuiet(s, lines, s.nextId))
  }
  const now = Math.round(s.job.security)
  if (stage === 'probation') return now <= PLAN_AT ? warn('low', PROBATION_LOW) : undefined
  if (now <= JOB_TUNING.plan.lowAt) warn('low', PLAN_LOW)
  if (goneFromWork(s)) warn('gone', PLAN_GONE)
}

/** On a plan the brief shows the plan where the tip was, so the morning's tip comes from HR, on your phone: not while she talks. */
export function sendMorningTip(s: GameState): void {
  const cause = s.job.plan && !s.job.call ? tipCause(s) : null
  if (cause) deliver(s, 'hr', CAUSES[cause].tip)
}

function deliver(s: GameState, kind: BossTextKind, text: string): void {
  const b = s.job.boss
  const t: BossText = { id: s.nextId++, kind, text, day: s.clock.day, minute: s.clock.minute, sec: s.clock.elapsedSec }
  b.texts.push(t)
  if (b.texts.length > B.keep) b.texts.splice(0, b.texts.length - B.keep)
  emit(s, { type: 'bossText', id: t.id, kind })
}

// ---------- her call ----------

/** Remember job security at the end of each second of play, for as long as she looks back. */
export function noteSecond(s: GameState): void {
  const { lately } = s.job.boss
  lately.push(s.job.security)
  if (lately.length > CALL.inSec) lately.shift()
}

/** Your name was just called in a meeting. */
export const calledOn = (s: GameState): boolean => s.work.meetings.some((m) => m.callout)

/** What it fell for, when it fell this fast and she has a call left for today and for this run. */
function fallingFast(s: GameState): Finding | null {
  const { lately, calls } = s.job.boss
  const today = calls.filter((day) => day === s.clock.day).length
  const fast = today < CALL.perDay && calls.length < CALL.perRun && Math.max(...lately) - s.job.security >= CALL.drop
  return fast ? worstOf(s, s.clock.day) : null
}

/** She rings, about what cost you the most today, in place of the texts for every rung this fall passed. */
function ring(s: GameState, worst: Finding): void {
  const b = s.job.boss
  while (b.rung < LAST && s.job.security <= RUNGS[b.rung]!.at) b.rung += 1
  b.calls.push(s.clock.day)
  s.job.call = { who: 'boss', finding: { ...worst, count: Math.max(1, worst.count) } } // a system lost yesterday costs today too
  emit(s, { type: 'callStarted', who: 'boss' })
}

// ---------- the night ----------

/**
 * The boss reads the review's hit at night, unless it fired you (the surprise): what she texts goes in the night's
 * notes, quoted, since the phone shows nothing over the summary. A wasted day 1 that the review takes to the floor so
 * ends on the plan that night, not at 9:00 the next morning. `closed`: HR closed your file tonight, and she says so.
 */
export function nightTexts(s: GameState, closed: boolean): SummaryLine[] {
  if (s.ending) return []
  const first = s.nextId
  if (closed) sendText(s, 'offPip')
  bossReads(s, true)
  return s.job.boss.texts
    .filter((t) => t.id >= first)
    .map((t): SummaryLine => ({ label: `${BOSS.name} texted: \u201c${t.text}\u201d`, tone: t.kind === 'offPip' ? 'good' : 'bad' }))
}
