// What the Feed tab shows: post order, ages, the job tag, likes, issue labels, the screenshot. Pure, so it is
// unit-tested.
//
// (user, 2026-11-27) The feed is noise with signal in it, not an early alert. A post about a live work emergency
// (category 'radar') looks like any other post unless the sim tagged it (post.tagged, rolled against
// mods.feedRadar). Only a tagged post may look different, sort differently or say what it is about: nothing here
// reads post.category or post.about for an untagged post.
import { TIERS } from '../../../content/tiers'
import { UPGRADES } from '../../../content/upgrades'
import { FEED_TUNING } from '../../../sim/systems/feed'
import { PROJECT_TUNING, canPostScreenshot } from '../../../sim/systems/project'
import type { GameState, Issue, Post, UpgradeDef } from '../../../sim/types'
import { fmtClock } from '../../../sim/util'

/** Progress units a real fix costs. */
export const FIX_COST = FEED_TUNING.fixCost

/** In-game minutes since the post went up. */
export function postAgeMin(s: GameState, p: Post): number {
  return Math.max(0, (s.clock.day - p.day) * 1440 + s.clock.minute - p.minute)
}

/** "now", "12m", "3h", "2d". */
export function fmtAge(min: number): string {
  if (min < 1) return 'now'
  if (min < 60) return `${Math.floor(min)}m`
  if (min < 1440) return `${Math.floor(min / 60)}h`
  return `${Math.floor(min / 1440)}d`
}

/** "10:42 AM" on day 3: when the post went up, for its tooltip. */
export function fmtStamp(p: Post): string {
  return `${fmtClock(p.minute)}, day ${p.day}`
}

/** "212", "4.8k", "1.2m". */
export function fmtCount(n: number): string {
  if (n < 1000) return String(Math.max(0, Math.round(n)))
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, '')}k`
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}m`
}

const ABOUT: Record<NonNullable<Post['about']>, string> = {
  breach: 'the breach',
  boss: 'your boss',
  meeting: 'a meeting',
  press: 'the press',
}

/** The keyword-alert tag on a tagged post: "about your job: the breach". Null for every untagged post. */
export function jobTag(p: Post): string | null {
  if (p.tagged !== true) return null
  const what = p.about ? ABOUT[p.about] : undefined
  return what ? `about your job: ${what}` : 'about your job'
}

/** A tagged post stays pinned to the top of the timeline this many in-game minutes (10 real seconds). */
export const PIN_MIN = 20

export interface TimelineItem {
  post: Post
  pinned: boolean
}

/**
 * The timeline, newest first as the sim keeps it, except that a freshly tagged post sits on top for a few seconds.
 * Untagged posts keep their place whatever they are about.
 */
export function timeline(s: GameState): TimelineItem[] {
  const pinned: TimelineItem[] = []
  const rest: TimelineItem[] = []
  for (const post of s.feed.posts) {
    if (post.tagged === true && postAgeMin(s, post) < PIN_MIN) pinned.push({ post, pinned: true })
    else rest.push({ post, pinned: false })
  }
  return [...pinned, ...rest]
}

/** The post you had read up to when you opened the feed: the first one older than the unread ones. */
export function lastReadId(s: GameState): string | null {
  const n = s.feed.unread
  if (n <= 0) return null
  return s.feed.posts[n]?.id ?? null
}

/**
 * The keyword alerts, in honest words. mods.feedRadar is the share of posts about your job that get tagged;
 * at 0 nothing is tagged and the only way to find them is to read everything.
 */
export type Alerts = { level: 'off'; next: UpgradeDef | null } | { level: 'some'; pct: number; next: UpgradeDef | null } | { level: 'all' }

export function alerts(s: GameState): Alerts {
  const r = Math.max(0, Math.min(1, s.mods.feedRadar))
  if (r >= 1) return { level: 'all' }
  const next = UPGRADES.filter((u) => !s.upgrades.owned.includes(u.id) && u.mods.some((m) => m.key === 'feedRadar')).sort((a, b) => a.tier - b.tier || a.cost - b.cost)[0] ?? null
  if (r <= 0) return { level: 'off', next }
  return { level: 'some', pct: Math.round(r * 100), next }
}

/** Two letters for the avatar: "uptime goblin" -> "UG", "@commitwatch" -> "CO", "Sol (Speedruns)" -> "SS". */
export function initials(name: string): string {
  const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  if (words.length >= 2) return (words[0]![0]! + words[1]![0]!).toUpperCase()
  return (words[0] ?? '?').slice(0, 2).toUpperCase()
}

/** An avatar colour from the handle alone, so a post's look never depends on what it is about. 0..359. */
export function avatarHue(handle: string): number {
  let h = 0
  for (let i = 0; i < handle.length; i++) h = (h * 31 + handle.charCodeAt(i)) | 0
  return Math.abs(h) % 360
}

/** "#214": a stable issue number from the id. */
export function issueNumber(issue: Issue): number {
  const m = /(\d+)$/.exec(issue.id)
  return 200 + (m ? Number(m[1]) : 0)
}

export const ISSUE_LABEL: Record<Issue['kind'], string> = {
  troll: 'troll',
  callout: 'callout',
  'real-bug': 'bug',
  'feature-request': 'feature request',
}

/** Issues to list: open ones first (newest first, as the sim keeps them), then closed ones. */
export function sortedIssues(issues: Issue[]): Issue[] {
  return [...issues.filter((i) => i.state === 'open'), ...issues.filter((i) => i.state !== 'open')]
}

export type ScreenshotState =
  | { kind: 'can'; tier: number; name: string; wishlists: number; heat: number }
  | { kind: 'posted'; next: string | null }
  | { kind: 'nothing' }

/** One screenshot per tier reached, of the tier you are at (the project system's rule), and what it brings. */
export function screenshotState(s: GameState): ScreenshotState {
  const tier = s.project.tier
  if (canPostScreenshot(s)) {
    return {
      kind: 'can',
      tier,
      name: TIERS[tier]?.name ?? `tier ${tier}`,
      wishlists: PROJECT_TUNING.screenshotWishlists[tier] ?? 0,
      heat: Math.round(PROJECT_TUNING.screenshotHeat * s.mods.heatGain),
    }
  }
  if (tier <= 0) return { kind: 'nothing' }
  return { kind: 'posted', next: TIERS[tier + 1]?.name ?? null }
}
