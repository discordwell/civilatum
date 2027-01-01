// What the Roblox window says of the build in words: the one line after a playtest, what Play has left to test, and how far
// the next build is. Pure, so a script reads the same.
import { BUGS, FEATURES, PIVOT, TIERS, buildOfTier, onWorld } from '../../../builds'
import type { BugId, FeatureId } from '../../../builds'
import { PLAYTEST_TEXT as T } from '../../../content/screens'
import { bugsOf, knowsBugs, shownTier, stampable, unstamped } from '../../../sim/systems/build'
import { afterwards } from '../../../sim/afterwards'
import { shownOn } from '../../../sim/systems/desk'
import { FINISHED_TITLE } from '../../panes'
import type { TestResult } from '../../../sim/systems/build/types'
import type { GameState } from '../../../sim/types'

const fill = (t: string, v: Record<string, string | number>): string =>
  t.replace(/\{(\w+)\}/g, (a, k: string) => String(v[k] ?? a))

const num = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',')

/** How a playtest that tested and found nothing ended. */
function endLine(r: TestResult, s: GameState): string {
  const { goal } = buildOfTier(r.tier)
  if (r.next !== undefined) return fill(T.ends.next, { build: buildOfTier(r.next).title })
  if (goal.kind === 'none' || r.ended === 'stream') return T.empty
  const { have, need, unit } = r.progress
  // A game of the open world that counts nothing says nothing.
  const how = unit ? T.progress.own : r.tier > PIVOT ? T.progress[unstamped(s).length > 1 ? 'island' : 'top'] : onWorld(r.tier) ? '' : T.progress[goal.kind]
  if (r.goalReached && r.falls > 0) return r.falls === 1 ? T.ends.fellOne : fill(T.ends.fell, { n: r.falls })
  const progress = fill(how, { have: num(have), need: num(need), unit: unit ?? '' })
  return fill(T.ends[r.goalReached ? 'goal' : r.ended], { progress, bug: r.heldBy ? BUGS[r.heldBy].name : '' }).replace(/, $/, '')
}

/** Not reported, and nobody had told him before that they are there. */
const gotAway = (r: TestResult, s: GameState): BugId[] => r.missed.filter((b) => s.build.bugs[b] === 'hidden')

/**
 * Under the line, which bugs they were: "2 bugs got away" had a stranger ask what a bug looks like (2026-12-29). Null where the line has the name itself. Whoever
 * has not reported two yet reads the key.
 */
export function awayNames(r: TestResult, s: GameState): string | null {
  const away = gotAway(r, s)
  if (away.length === 0 || (away.length === 1 && r.stamped.length + r.found.length === 0)) return null
  const names = away.slice(0, 3).map((b) => BUGS[b].name)
  return `${names.join('. ')}.${away.length > 3 ? ` ${T.result.more.replace('{n}', String(away.length - 3))}` : ''}${knowsBugs(s) ? '' : ` ${T.result.key}`}`
}

/** The line after the stamps: "2 working, 1 bug found". */
export function resultLine(r: TestResult, s: GameState): string {
  const R = T.result
  // One that had been reported before is no news that it showed again.
  const away = gotAway(r, s)
  const n = { tested: r.stamped.length, found: r.found.length, away: away.length }
  if (n.tested + n.found === 0) {
    if (n.away === 0) return endLine(r, s)
    return n.away === 1 ? fill(R.missed, { bug: BUGS[away[0]!].name }) : fill(R.missedMore, { n: n.away })
  }
  const { title, features } = buildOfTier(r.tier)
  if (n.found + n.away === 0 && features.every((f) => s.build.features[f].stamped)) return fill(R.all, { build: title })
  return [
    n.tested > 0 && fill(R.tested, { n: n.tested }),
    n.found > 0 && (n.found === 1 ? R.foundOne : fill(R.found, { n: n.found })),
    n.away > 0 && (n.found > 0 ? fill(R.away, { n: n.away }) : n.away === 1 ? R.awayOne : fill(R.awayMore, { n: n.away })),
  ]
    .filter(Boolean)
    .join(', ')
}

/**
 * How far it is: the next build and the share of the way there, and once there is none, what is still to test, `most` of it
 * by name.
 */
export function ahead(s: GameState, most = Infinity): { text: string; share: number | null } | null {
  const tier = shownTier(s)
  const next = TIERS[tier + 1]
  if (next) {
    const from = TIERS[tier]!.points
    return { text: fill(T.next, { build: next.title }), share: Math.min(1, (s.build.points - from) / (next.points - from)) }
  }
  const left = unstamped(s).map((f) => FEATURES[f].name)
  if (left.length === 0) return null
  if (left.length === 1) return { text: fill(T.leftTop, { feature: left[0]! }), share: null }
  const features = left.length <= most ? left.join(', ') : fill(T.leftMore, { features: left.slice(0, most - 1).join(', '), n: left.length - most + 1 })
  return { text: fill(T.left, { features }), share: null }
}

/**
 * Why a playtest would test nothing now, or null while there is something in it: a feature to test, or a build nobody has
 * played.
 */
export function nothingToTest(s: GameState): string | null {
  const tier = shownTier(s)
  const { features } = buildOfTier(tier)
  if (features.length === 0 || !s.build.played.includes(tier) || stampable(s, tier).length > 0) return null
  const open = features.filter((f) => !s.build.features[f].stamped)
  if (open.length === 0) return T.allTested
  const bugs = open.reduce((n, f) => n + bugsOf(s, f, 'known').length, 0)
  if (bugs > 0) return bugs === 1 ? T.fixOne : fill(T.fixMore, { n: bugs })
  const nearest = open.reduce((a, f) => (built(s, f) > built(s, a) ? f : a))
  return fill(T.building, { feature: FEATURES[nearest].name, pct: Math.floor(100 * built(s, nearest)) })
}

const built = (s: GameState, f: FeatureId): number => s.build.features[f].done / FEATURES[f].points

/** Bugs reported in the playtest that runs: "3 bugs". */
export const bugCount = (n: number): string => (n === 1 ? T.bugs.one : fill(T.bugs.more, { n }))

/** The night's line for a playtest the stream ended under today: that it kept what it had, and what that was. */
export function nightLine(s: GameState): string | null {
  const r = s.build.lastTest
  if (!r || r.ended !== 'stream' || r.day !== s.clock.day) return null
  const { id } = buildOfTier(r.tier)
  const build = afterwards(s) ? FINISHED_TITLE : buildOfTier(r.tier).title
  // It had been off the stream for hours, and he was in Deadwatch (a newcomer, 2026-12-29).
  if (r.stamped.length + r.found.length === 0 && !shownOn(s.desk).includes('roblox')) return null
  const line = r.stamped.length + r.found.length === 0 ? fill(T.night.none, { build }) : fill(T.night.kept, { build, what: resultLine(r, s) })
  // What the island remembers of him (world/games/bigCheese/rules.ts Kept): which stretch of the road, or which part of the climb.
  const { way = 0, part } = (s.build.memory[id] ?? {}) as { way?: number; part?: number }
  return way > 0 || part !== undefined ? `${line} ${T.night.waits}` : line
}
