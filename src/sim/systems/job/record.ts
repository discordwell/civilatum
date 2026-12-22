// HR's record of you (job.record), for today and the days before it that she looks back over: what took job security, by
// cause, and how each thing she can ask of you went. Her pie is the first, her percentages are the second.
// (user, 2026-12-22) "They need to see sort of the major factors so the pie chart is showing their relative importance."
// The points are what each cause really took, after any floor: they add up to what you lost. The count is of the things
// themselves (away: in-game minutes shown as Away), whatever the floor left of their cost.
import { OFF_RAILS } from '../../../content/chatter'
import { DAY_START_MIN, WORK_END_MIN } from '../../types'
import type { DayRecord, Finding, GameEvent, GameState, GoalKind, JobCause, Loss, Tally } from '../../types'
import { JOB_TUNING } from './tuning'

const P = JOB_TUNING.plan

/** Today's entry, started when the day has none yet; the days HR no longer looks back over go. */
export function recordToday(s: GameState): DayRecord {
  const day = s.clock.day
  const last = s.job.record.at(-1)
  if (last?.day === day) return last
  const today: DayRecord = { day, lost: {}, went: {} }
  s.job.record = [...s.job.record.filter((d) => d.day > day - P.lookBackDays), today]
  return today
}

// ---------- what took job security ----------

function lossOf(s: GameState, cause: JobCause): Loss {
  return (recordToday(s).lost[cause] ??= { points: 0, count: 0 })
}

/** `points` of job security went to `cause`. */
export function recordPoints(s: GameState, cause: JobCause, points: number): void {
  lossOf(s, cause).points += points
}

/** `n` more of what the cause counts. */
export function recordThings(s: GameState, cause: JobCause, n = 1, example?: string): void {
  const loss = lossOf(s, cause)
  loss.count += n
  if (example) loss.example = example
}

/** Who wrote it, which meeting, what went down: the name on what an event is about, if HR would mention it. */
export function nameOf(s: GameState, ev: GameEvent): string | undefined {
  const w = s.work
  const person = (from: string | undefined): string | undefined => from?.split(',')[0]
  switch (ev.type) {
    case 'emailMissed':
    case 'emailHandled': {
      // Missed: somebody real who was waiting. Handled wrong: the phish, if that is what you answered.
      const e = w.emails.find((x) => x.id === ev.emailId)
      return e?.kind === (ev.type === 'emailMissed' ? 'ask' : 'phish') ? person(e.fromName) : undefined
    }
    case 'pingMissed':
      return w.pings.find((x) => x.id === ev.pingId)?.fromName
    case 'meetingSkipped':
    case 'calloutMissed':
      return w.meetings.find((m) => m.id === ev.meetingId)?.title
    case 'nodeCompromised':
      return s.incident.nodes.find((n) => n.id === ev.nodeId)?.name
    default:
      return undefined
  }
}

/** The cause an event is one more thing of. Away counts minutes and a review its night: job/index.ts adds those. */
export function causeOf(ev: GameEvent): JobCause | null {
  switch (ev.type) {
    case 'emailMissed':
      return 'mail'
    case 'pingMissed':
      return 'chat'
    case 'meetingSkipped':
    case 'calloutMissed':
      return 'meetings'
    case 'emailHandled':
      return ev.result === 'wrong' ? 'mistakes' : null
    case 'pingHandled':
      return ev.good ? null : 'mistakes'
    case 'nodeCompromised':
      return 'systems'
    case 'congressLetter':
      return 'public'
    case 'agentOffRails':
      return OFF_RAILS.find((d) => d.id === ev.contentId)?.effect === 'jobSecurity' ? 'agents' : null
    default:
      return null
  }
}

/** What took points over `days`, the most first. */
function ranked(days: readonly DayRecord[]): Finding[] {
  const sums = new Map<JobCause, Finding>()
  for (const { lost } of days) {
    for (const [cause, loss] of Object.entries(lost) as [JobCause, Loss][]) {
      const sum: Finding = sums.get(cause) ?? { cause, points: 0, count: 0 }
      const example = loss.example ?? sum.example
      sums.set(cause, { cause, points: sum.points + loss.points, count: sum.count + loss.count, ...(example ? { example } : {}) })
    }
  }
  return [...sums.values()].filter((f) => f.points > 0).sort((a, b) => b.points - a.points)
}

/** What cost the most on `day`, `but` for one cause: the night's biggest cost, the next morning's tip. */
export function worstOf(s: GameState, day: number, but?: JobCause): Finding | null {
  return ranked(s.job.record.filter((d) => d.day === day)).find((f) => f.cause !== but) ?? null
}

/**
 * What the morning's tip is about. (user, 2026-12-22) "I do think the game should provide you tips" until you start doing
 * well: after a C or worse, or with job security under your boss's first rung, what cost the most yesterday.
 */
export function tipCause(s: GameState): JobCause | null {
  const short = /^[CDF]/.test(s.job.lastGrade) || s.job.security < JOB_TUNING.boss.rungs[0].at
  return short ? (worstOf(s, s.clock.day - 1)?.cause ?? null) : null
}

/** A bad night is what the day's misses did, over again: it is never a slice of its own. */
const NEVER_A_SLICE: ReadonlySet<JobCause> = new Set(['review'])

/** The slices of HR's pie: the biggest causes on her record, `slices` at most. The rest of it is Other (otherShare). */
export function findingsOf(s: GameState): Finding[] {
  const all = ranked(s.job.record)
  const total = all.reduce((sum, f) => sum + f.points, 0)
  return all.filter((f) => !NEVER_A_SLICE.has(f.cause)).filter((f, i) => i === 0 || f.points >= P.sliceShare * total).slice(0, P.slices)
}

/** Points on her record that no finding has. */
export function otherPoints(s: GameState, findings: readonly Finding[]): number {
  const named = new Set(findings.map((f) => f.cause))
  return ranked(s.job.record).reduce((sum, f) => sum + (named.has(f.cause) ? 0 : f.points), 0)
}

// ---------- how it went ----------

/** One more thing for a tally: it went right or it did not. */
export interface Change { kind: GoalKind; ok: number; all: number }
const went = (kind: GoalKind, right: boolean): Change => ({ kind, ok: right ? 1 : 0, all: 1 })

/** The minutes of today's work hours in the last `waited`: what landed last night waited since nine. */
function businessMinutes(s: GameState, waited: number): number {
  const now = s.clock.minute
  return Math.max(0, Math.min(now, WORK_END_MIN) - Math.max(DAY_START_MIN, now - waited))
}

/** What an event says of the things HR can ask of you. Her percentages do not care whether it was you or your deputy. */
export function changesOf(s: GameState, ev: GameEvent): Change[] {
  switch (ev.type) {
    case 'emailHandled': {
      const inTime = went('mail', businessMinutes(s, ev.waited) <= P.mailHours * 60)
      return ev.by === 'you' && ev.result !== 'unneeded' ? [inTime, went('mistakes', ev.result === 'right')] : [inTime]
    }
    case 'emailMissed':
      return [went('mail', false)]
    case 'pingHandled':
      return ev.auto ? [went('chat', true)] : [went('chat', true), went('mistakes', ev.good)]
    case 'pingMissed':
      return [went('chat', false)]
    case 'meetingJoined': // "on time": while it rings is the only time you can
      return [went('meetings', true)]
    case 'meetingSkipped':
      return [went('meetings', false)]
    case 'nodeContained': // a probe stopped, not a fallen system isolated
      return s.incident.nodes.find((n) => n.id === ev.nodeId)?.state === 'ok' ? [went('systems', true)] : []
    case 'nodeCompromised':
      return [went('systems', false)]
    default:
      return []
  }
}

export function addTo(t: Tally, { ok, all }: Change): void {
  t.all += all
  t.ok += ok
}

export function recordChange(s: GameState, c: Change): void {
  addTo((recordToday(s).went[c.kind] ??= { ok: 0, all: 0 }), c)
}

/** The share of it that went right, or null with nothing to go by. */
export const shareOf = (t: Tally): number | null => (t.all > 0 ? t.ok / t.all : null)

/** The share her whole record shows for `kind`. */
export function shareOnRecord(s: GameState, kind: GoalKind): number | null {
  const sum: Tally = { ok: 0, all: 0 }
  for (const d of s.job.record) {
    const t = d.went[kind]
    if (t) addTo(sum, { kind, ...t })
  }
  return shareOf(sum)
}
