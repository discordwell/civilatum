// Pieces every part of the job uses: scoring, arrival pacing, content picks and text tokens.
import type { GameState, JobCause } from '../../types'
import { PEOPLE } from '../../../content/work'
import type { PersonDef } from '../../../content/types'
import { pick, rand, randRange } from '../../rng'
import { clamp, isLookingAt, isWorkHours } from '../../util'
import { LETTER_LATE, LETTER_WRONG, adjustSecurity, covers, recordWork } from '../job'
import { WORK } from './tuning'

/** Why job security moved. The job unit shows these in toasts and the day summary. */
export const REASON = {
  emailRight: 'Email handled',
  emailDelegated: 'Your deputy answered an email',
  deputyPhished: 'Your deputy clicked a phish',
  emailWrong: 'Wrong call on an email',
  emailMissed: 'Missed an email',
  pingGood: 'Good reply on chat',
  pingBad: 'Bad reply on chat',
  pingLeak: 'Let slip about the agents',
  pingMissed: 'Left a ping on read',
  away: 'Showing Away',
  meetingSkipped: 'Skipped a meeting',
  calloutAnswered: 'Bluffed through a callout',
  calloutMissed: 'Silent when called on',
  letterWrong: LETTER_WRONG,
  letterLate: LETTER_LATE,
  letterDone: 'Answered Congress',
} as const

// Every penalty and reward of the job lands in one of the three settle functions below: job security first,
// then today's grade. `cause` is the line of HR's record it belongs to (job/causes.ts).

/** 0..1: the share of an item's clock still left. An item with no clock at all is answered at the buzzer. */
export function shareLeft(left: number, total: number): number {
  return total > 0 ? clamp(left / total, 0, 1) : 0
}

const lerp = ([late, prompt]: readonly [number, number], share: number): number => late + (prompt - late) * share

/**
 * (user, 2026-11-27) Response time is the grade: a right answer earns `reward` scaled by the share of its clock
 * left, and counts toward the grade by the same share. Handling anything yourself ends a streak of misses; your
 * deputy answering for you (`yours` false) does not, since you are still not there.
 */
export function settleRight(s: GameState, reward: readonly [number, number], share: number, reason: string, cause: JobCause, weight: number, yours = true): void {
  if (yours) s.work.missStreak = 0
  const security = lerp(reward, share)
  if (security !== 0) adjustSecurity(s, security, reason, cause)
  recordWork(s, 'handled', weight * lerp(WORK.promptWeight, share))
}

/** A wrong answer: you were there, so the streak of misses ends (not when it was your deputy's, `yours` false). */
export function settleWrong(s: GameState, security: number, reason: string, cause: JobCause, weight: number, yours = true): void {
  if (yours) s.work.missStreak = 0
  adjustSecurity(s, security, reason, cause)
  recordWork(s, 'fumbled', weight)
}

/**
 * (user, 2026-11-27) Away for a whole day while something is happening: you are probably fired. True in work hours
 * once you have been off the work laptop past the grace, whatever your status dot says: the mouse jiggler keeps the
 * dot green (no Away drain, no faster pings), but nobody is answering.
 */
export function isAway(s: GameState): boolean {
  return isWorkHours(s) && !isLookingAt(s, 'work') && s.work.awaySec >= s.mods.awayGraceSec
}

/**
 * (user, 2026-11-27) A miss. While you are Away each miss in a row costs awayMissGrowth more than the last; one that HR's
 * plan spares you is no part of the row.
 */
export function settleMissed(s: GameState, security: number, reason: string, cause: JobCause, weight: number): void {
  const away = isAway(s)
  const mult = away ? Math.pow(1 + WORK.awayMissGrowth, s.work.missStreak) : 1
  if (away && !covers(s, cause)) s.work.missStreak += 1
  adjustSecurity(s, security * mult, reason, cause)
  recordWork(s, 'missed', weight)
}

/** Something answered for you (auto-reply, notetaker): it counts as handled at the buzzer and earns nothing. */
export function settleAuto(s: GameState, weight: number): void {
  recordWork(s, 'handled', weight * WORK.promptWeight[0])
}

/** True when any work arrives at all: mods.workLoad 0 means none (no mail, pings or meetings). */
export function workArrives(s: GameState): boolean {
  return s.mods.workLoad > 0
}

/** How much more work arrives than on day 1 at base mods: mods.workLoad, growing every day up to a ceiling. */
export function workLoad(s: GameState): number {
  return s.mods.workLoad * Math.min(WORK.maxLoadGrowth, Math.pow(1 + WORK.loadGrowthPerDay, s.clock.day - 1))
}

/** How fast mail and chat come: slower while you are at the work laptop, faster while you are not, in work hours (WORK.pile). */
export const pileSpeed = (s: GameState): number => (!isWorkHours(s) ? 1 : isLookingAt(s, 'work') ? WORK.pile.here : WORK.pile.gone)

/** Seconds until the next arrival: a draw from `gap`, shortened by the work load, stretched after hours. */
export function nextGap(s: GameState, gap: readonly [number, number]): number {
  const afterHours = isWorkHours(s) ? 1 : WORK.afterHoursSlowdown
  return (randRange(s, gap[0], gap[1]) * afterHours) / Math.max(workLoad(s), 0.01)
}

/** One key of `odds`, with chance proportional to its weight. Zero weights never come up unless all are zero. */
export function weightedPick<K extends string | number>(s: GameState, odds: readonly (readonly [K, number])[]): K {
  const live = odds.filter(([, w]) => w > 0)
  if (live.length === 0) return odds[0]![0]
  let roll = rand(s) * live.reduce((sum, [, w]) => sum + w, 0)
  for (const [k, w] of live) {
    roll -= w
    if (roll < 0) return k
  }
  return live[live.length - 1]![0]
}

/**
 * A piece of content, fresh this run where possible, preferring items that satisfy `prefer`.
 * Once the pool runs dry it reuses seen items. Records the pick in work.seenContent.
 */
export function pickContent<T extends { id: string }>(s: GameState, pool: readonly T[], prefer: (item: T) => boolean = () => true): T | null {
  const seen = s.work.seenContent
  const fresh = pool.filter((it) => !seen.includes(it.id))
  const tiers = [fresh.filter(prefer), fresh, pool.filter(prefer), pool]
  const from = tiers.find((t) => t.length > 0)
  if (!from) return null
  const got = pick(s, from)
  if (!seen.includes(got.id)) seen.push(got.id)
  return got
}

const NOBODY: PersonDef = { id: 'nobody', name: 'Unknown', role: '' }
export function person(id: string): PersonDef {
  return PEOPLE.find((p) => p.id === id) ?? NOBODY
}

/** Fill the content tokens: {attacker} is whoever the incident picked, {attackerSlug} its domain-safe form. */
export function fillText(s: GameState, text: string): string {
  if (!text.includes('{')) return text
  const attacker = s.incident.attacker || 'the attackers'
  const slug = attacker.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return text.replaceAll('{attackerSlug}', slug).replaceAll('{attacker}', attacker)
}
