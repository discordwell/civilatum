// What the Roblox window's report says of a playtest the sim filed: why its drive ended, in the engine's own end reason
// and numbers, and, when it stamped nothing, what would stamp or why nothing can yet. Pure, so each reason is a test.
import { FEATURES, buildOfTier } from '../../../builds'
import type { FeatureId } from '../../../builds'
import { PLAYTEST_TEXT as T } from '../../../content/screens'
import { bugsOf, complete } from '../../../sim/systems/build'
import type { TestResult } from '../../../sim/systems/build/types'
import type { GameState } from '../../../sim/types'

const fill = (t: string, v: Record<string, string | number>): string =>
  t.replace(/\{(\w+)\}/g, (a, k: string) => String(v[k] ?? a))

const num = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',')

/** Whole seconds of driving, as the countdown showed them. */
const secs = (sec: number): number => Math.round(sec)

/** "Car", "Car and Track", "Car, Track and 2 more". */
function names(fs: readonly FeatureId[]): string {
  const n = fs.map((f) => FEATURES[f].name)
  if (n.length <= 2) return n.join(' and ')
  return `${n[0]}, ${n[1]} and ${n.length - 2} more`
}

/** Why the playtest ended, in one line. */
export function whyLine(r: TestResult): string {
  const goal = buildOfTier(r.tier).goal
  const v = {
    sec: secs(r.seconds),
    have: num(r.progress.have),
    need: num(r.progress.need),
    distance: num(r.distance),
  }
  if (goal.kind === 'none') return T.empty
  if (r.goalReached) {
    const at = { ...v, sec: secs(r.goalSec ?? r.seconds) }
    return fill(T.goal[goal.kind], at) + fill(T.then[r.ended], v)
  }
  const line = fill(T[r.ended === 'goal' ? 'time' : r.ended], { ...v, progress: fill(T.progress[goal.kind], v) })
  if (r.falls <= 0) return line
  return `${line} ${r.falls === 1 ? T.falls.one : fill(T.falls.more, { n: r.falls })}`
}

/**
 * When the playtest stamped nothing, what would: the goal to reach and the features it stamps (complete, unstamped, no
 * filed bug on them, as the sim stamps them), or why none can yet. Null when it stamped something.
 */
export function nextLine(r: TestResult, s: GameState): string | null {
  if (r.stamped.length > 0) return null
  const cfg = buildOfTier(r.tier)
  if (cfg.goal.kind === 'none') return null
  const open = cfg.features.filter((f) => !s.build.features[f].stamped)
  if (open.length === 0) return fill(T.allStamped, { build: cfg.title })
  const ready = open.filter((f) => complete(s, f) && bugsOf(s, f, 'known').length === 0)
  if (ready.length > 0) {
    if (r.goalReached) return fill(T.showed, { features: names(ready) })
    const how = fill(T.how[cfg.goal.kind], { need: num(r.progress.need) })
    return fill(T.toStamp, { how, features: names(ready) })
  }
  if (open.some((f) => bugsOf(s, f, 'known').length > 0)) return T.fixFirst
  const nearest = open.reduce((a, f) => (share(s, f) > share(s, a) ? f : a))
  return fill(T.building, { feature: FEATURES[nearest].name, pct: Math.floor(100 * share(s, nearest)) })
}

const share = (s: GameState, f: FeatureId): number => s.build.features[f].done / FEATURES[f].points
