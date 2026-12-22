// HR's record: what took job security, by cause (job.losses), for today and the days before it that HR looks back over.
// (user, 2026-12-22) "You should be like, 'Here are the causes,' and sort of, 'Here's how much they matter.'"
// The points are what each cause really took, after any floor: they add up to what you lost. The count is of the things
// themselves (away: in-game minutes shown as Away), whatever the floor left of their cost.
import { OFF_RAILS } from '../../../content/chatter'
import type { DayLosses, Finding, GameEvent, GameState, JobCause, Loss } from '../../types'
import { JOB_TUNING } from './tuning'

const P = JOB_TUNING.plan

/** Today's entry, started when the day has none yet; the days HR no longer looks back over go. */
export function lossesToday(s: GameState): DayLosses {
  const day = s.clock.day
  const last = s.job.losses.at(-1)
  if (last?.day === day) return last
  const today: DayLosses = { day, by: {} }
  s.job.losses = [...s.job.losses.filter((d) => d.day > day - P.lookBackDays), today]
  return today
}

function lossOf(s: GameState, cause: JobCause): Loss {
  return (lossesToday(s).by[cause] ??= { points: 0, count: 0 })
}

/** `points` of job security went to `cause`. */
export function recordPoints(s: GameState, cause: JobCause, points: number): void {
  lossOf(s, cause).points += points
}

/** `n` more of what the cause counts. */
export function recordThings(s: GameState, cause: JobCause, n = 1): void {
  lossOf(s, cause).count += n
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
function ranked(days: readonly DayLosses[]): Finding[] {
  const sums = new Map<JobCause, Finding>()
  for (const { by } of days) {
    for (const [cause, loss] of Object.entries(by) as [JobCause, Loss][]) {
      const sum = sums.get(cause) ?? { cause, points: 0, count: 0 }
      sums.set(cause, { cause, points: sum.points + loss.points, count: sum.count + loss.count })
    }
  }
  return [...sums.values()].filter((f) => f.points > 0).sort((a, b) => b.points - a.points)
}

/** What cost the most on `day`, `but` for one cause: the night's biggest cost, the next morning's tip. */
export function worstOf(s: GameState, day: number, but?: JobCause): Finding | null {
  return ranked(s.job.losses.filter((d) => d.day === day)).find((f) => f.cause !== but) ?? null
}

/**
 * What the morning's tip is about. (user, 2026-12-22) "I do think the game should provide you tips" until you start doing
 * well: after a C or worse, or with job security under your boss's first rung, what cost the most yesterday.
 */
export function tipCause(s: GameState): JobCause | null {
  const short = /^[CDF]/.test(s.job.lastGrade) || s.job.security < JOB_TUNING.boss.rungs[0].at
  return short ? (worstOf(s, s.clock.day - 1)?.cause ?? null) : null
}

/** What HR reads out: the biggest causes on her record, leaving out the ones too small for a line. */
export function findingsOf(s: GameState): Finding[] {
  const all = ranked(s.job.losses)
  const total = all.reduce((sum, f) => sum + f.points, 0)
  return all.filter((f, i) => i === 0 || f.points >= P.findingShare * total).slice(0, P.findings)
}
