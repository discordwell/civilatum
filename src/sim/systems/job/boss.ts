// (user, 2026-11-29) "so let's make the threats less of an unmistakeable thing. When I got fired it was a fucking
// surprise, so it gets to be a bit of a surprise for the player as well. They get a text message from their boss at
// every threshold, with the final one being a notification that they've been put on a performance improvement plan."
// Your boss reads job security as it moves and texts your phone: once for each rung it falls to or through, the last
// rung being the performance improvement plan (job/plan.ts), whose text says HR is waiting for your call. The phone
// (ui/shell/BossText) shows each text a few seconds wherever you are, and keeps the history.
// (user, 2026-12-22) "If you're on a rapidly decreasing trajectory, I even think it would be fine to have a call from
// your manager or from somebody where they're like, 'Hey what's going on?'" When it falls fast she rings instead.
import { BOSS, BOSS_TEXTS } from '../../../content/boss'
import { CAUSES, GOALS } from '../../../content/hr'
import type { BossState, BossText, BossTextKind, GameState, GoalKind, SummaryLine } from '../../types'
import { pickQuiet } from '../../rng'
import { emit, weekdayOf } from '../../util'
import { tipCause, worstOf } from './causes'
import { JOB_TUNING } from './tuning'

const B = JOB_TUNING.boss
const CALL = JOB_TUNING.bossCall
const RUNGS = B.rungs
const LAST = RUNGS.length - 1 // the plan's rung

export function freshBoss(): BossState {
  return { rung: 0, pips: 0, lately: [], calls: [], texts: [] }
}

/** Where security must climb back to before the rung at `index`, one above the plan's, can text again. */
const rearmAt = (index: number): number => RUNGS[index]!.at + B.rearm

/**
 * Each rung security falls to or through texts once, in order down. A big loss that passes several rungs texts each of
 * them, one at a time: in the day the next waits B.spacingSec after the last, so each shows on the phone on its own
 * (ui/shell/BossText). A plan does not wait: every text she still owed comes with the plan's, which is the one that
 * shows. Climbing back past a rung's rearm level lets it text again, in silence, except the plan's: coming off it is one
 * text. Runs each tick of the day (job tick), and once at night after the review (`night`), when the texts come all
 * together: the night's summary quotes them, and a plan the review brings is that night's.
 */
export function bossReads(s: GameState, night = false): void {
  const b = s.job.boss
  const sec = s.job.security
  if (s.job.plan) {
    while (b.rung <= LAST) sendText(s, RUNGS[b.rung++]!.kind)
    return
  }
  if (b.rung > LAST) {
    if (!night && justTexted(s)) return
    b.rung = LAST
    sendText(s, 'offPip')
  }
  while (b.rung < LAST && sec <= RUNGS[b.rung]!.at) {
    if (!night && calledOn(s)) return // somebody is waiting for your answer: she can wait too
    if (!night && fallingFast(s)) return ring(s)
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
  const lines = BOSS_TEXTS[kind]
  // The run's dice pick the words without moving: a text changes nothing else that happens (the same game, same day).
  deliver(s, kind, pickQuiet(s, before > 0 ? lines.again : lines.first, s.nextId))
}

/** HR signs a change off, on your phone too. */
export function sendSignOff(s: GameState, kind: GoalKind): void {
  deliver(s, 'hr', GOALS[kind].signedOff)
}

/** On a plan the brief shows the plan where the tip was, so the morning's tip comes from HR, on your phone. */
export function sendMorningTip(s: GameState): void {
  const cause = s.job.plan?.stage === 'on' ? tipCause(s) : null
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
const calledOn = (s: GameState): boolean => s.work.meetings.some((m) => m.callout)

/** It fell this fast, and she has a call left for today and for this run. */
function fallingFast(s: GameState): boolean {
  const { lately, calls } = s.job.boss
  const today = calls.filter((day) => day === s.clock.day).length
  return today < CALL.perDay && calls.length < CALL.perRun && Math.max(...lately) - s.job.security >= CALL.drop
}

/** She rings, about what cost you the most today, in place of the texts for every rung this fall passed. */
function ring(s: GameState): void {
  const b = s.job.boss
  while (b.rung < LAST && s.job.security <= RUNGS[b.rung]!.at) b.rung += 1
  b.calls.push(s.clock.day)
  s.job.call = { who: 'boss', finding: worstOf(s, s.clock.day)! } // it fell today, so something took it
  emit(s, { type: 'callStarted', who: 'boss' })
}

// ---------- the night ----------

/**
 * The boss reads the review's hit at night, unless it fired you (the surprise): what she texts goes in the night's
 * notes, quoted, since the phone shows nothing over the summary. A wasted day 1 that the review takes to the floor so
 * ends on the plan that night, not at 9:00 the next morning.
 */
export function nightTexts(s: GameState): SummaryLine[] {
  if (s.ending) return []
  const first = s.nextId
  bossReads(s, true)
  return s.job.boss.texts
    .filter((t) => t.id >= first)
    .map((t): SummaryLine => ({ label: `${BOSS.name} texted: \u201c${t.text}\u201d`, tone: t.kind === 'offPip' ? 'good' : 'bad' }))
}

/** The night's report card remembers the plan: put on it today, taken off it today, or how far it has come. */
export function planNotes(s: GameState): SummaryLine[] {
  const today = s.job.boss.texts.filter((t) => t.day === s.clock.day)
  const notes: SummaryLine[] = []
  if (today.some((t) => t.kind === 'pip')) notes.push({ label: 'Put on a performance improvement plan', tone: 'bad' })
  if (today.some((t) => t.kind === 'offPip')) notes.push({ label: 'Off the performance improvement plan', tone: 'good' })
  const plan = s.job.plan
  if (plan?.stage === 'on') {
    const made = plan.goals.filter((g) => g.met).length
    notes.push({
      label: `Improvement plan: ${made} of ${plan.goals.length} changes made. ${B.offPip} by 5 PM ${weekdayOf(plan.dueDay)}`,
      tone: made > 0 ? 'neutral' : 'bad',
    })
  }
  return notes
}
