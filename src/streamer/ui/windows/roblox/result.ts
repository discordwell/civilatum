// What the Roblox window says of a playtest: before it, the goal and what it stamps, and whether the stream has time
// for it; after it, why its drive ended, in the engine's own end reason and numbers, and, when it stamped nothing, what
// would stamp or why nothing can yet. Pure, so each line is a test.
import { BUGS, FEATURES, buildOfTier, carHolders, isMouse, longestTest } from '../../../builds'
import type { BugId, BuildConfig, FeatureId } from '../../../builds'
import { PLAYTEST_TEXT as T } from '../../../content/screens'
import { bugsOf, complete, gone } from '../../../sim/systems/build'
import type { TestResult } from '../../../sim/systems/build/types'
import { CLOCK } from '../../../sim/systems/clock'
import type { GameState } from '../../../sim/types'

const fill = (t: string, v: Record<string, string | number>): string =>
  t.replace(/\{(\w+)\}/g, (a, k: string) => String(v[k] ?? a))

const num = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',')

/** Whole seconds of driving, as the countdown showed them. */
const secs = (sec: number): number => Math.round(sec)

/**
 * "Car", "Car and Ramps", "Car, Ramps and 2 more"; "plus" where a name has its own "and" (verify-playtest-w3k-r1: "The
 * Family and Supplies and Stops"): "The Family plus Supplies and Stops".
 */
function names(fs: readonly FeatureId[]): string {
  const n = fs.map((f) => FEATURES[f].name)
  const and = n.some((x) => x.includes(' and ')) ? ' plus ' : ' and '
  if (n.length <= 2) return n.join(and)
  return `${n[0]}, ${n[1]}${and}${n.length - 2} more`
}

/** Why the playtest ended, in one line. */
export function whyLine(r: TestResult): string {
  const cfg = buildOfTier(r.tier)
  const goal = cfg.goal
  const v = {
    sec: secs(r.seconds),
    have: num(r.progress.have),
    need: num(r.progress.need),
    distance: num(r.distance),
    n: r.falls,
    m: r.longestFall,
    // Curly quotes, as the line before Play has them (verify-playtest-w3k-r2: "Pausing locks the game held the car").
    bug: r.heldBy ? `“${BUGS[r.heldBy].name}”` : 'A filed bug',
  }
  if (goal.kind === 'none') return T.empty
  if (r.ended === 'stream') return fill(T.stream, v)
  const off = isMouse(cfg) ? T.tumbles : T.falls
  const falls = r.falls <= 0 ? '' : ` ${fill(r.falls === 1 ? off.one : off.more, v)}`
  if (r.goalReached) {
    const at = { ...v, sec: secs(r.goalSec ?? r.seconds) }
    return fill(T.goal[goal.kind], at) + fill(T.then[r.ended], v) + (isMouse(cfg) ? falls : '')
  }
  return fill(T[r.ended === 'goal' ? 'time' : r.ended], { ...v, progress: fill(T.progress[goal.kind], v) }) + falls
}

/**
 * When the playtest stamped nothing, what would: the goal to reach and the features it stamps (complete, unstamped, no
 * filed bug on them, as the sim stamps them), or why none can yet; with a newer build out, the next test is that one's.
 * Null when it stamped something.
 */
export function nextLine(r: TestResult, s: GameState): string | null {
  if (r.stamped.length > 0) return null
  const cfg = buildOfTier(r.tier)
  if (cfg.goal.kind === 'none') return null
  // A new build came out during the test: this one's goal is not there to reach any more.
  const now = buildOfTier(s.build.tier)
  if (now.tier !== cfg.tier) return fill(gone(s, cfg.features[0]!) ? T.gone : T.newer, { build: now.title })
  const open = cfg.features.filter((f) => !s.build.features[f].stamped)
  if (open.length === 0) return fill(T.allStamped, { build: cfg.title })
  // A bug that holds the car for good keeps every goal out of reach until it is fixed.
  if (r.ended === 'held' || heldBy(s, cfg)) return T.fixFirst
  const ready = readyOf(s, open)
  if (ready.length === 0) return notYet(s, open)
  // A bug that showed and was not filed spoils its feature's stamp whether or not the goal was reached: it shows again
  // next test (verify-playtest-w3k-r2: after a stand-still test on CAR GAME with "The car is the size of a building"
  // on screen the report said "Touch the green pad to stamp Car.", and the pad stamps nothing while that bug shows).
  const missed = r.missed.filter((b) => ready.includes(BUGS[b].feature))
  const spoiled = ready.filter((f) => missed.some((b) => BUGS[b].feature === f))
  const clean = ready.filter((f) => !spoiled.includes(f))
  const toStamp = fill(T.toStamp, { how: howOf(cfg), features: names(clean) })
  if (spoiled.length > 0) {
    // verify-playtest-w3k-r1: a new player's first report said "Car showed a bug, so no stamp." and not which bug, nor
    // that B files it.
    // Curly quotes: a bug's name may carry straight ones (Every trick is called "Kickflip").
    const bugs = missed.map((b) => `“${BUGS[b].name}”`).join(', ')
    const line = fill(T.showedBug, { features: names(spoiled), bugs })
    return r.goalReached || clean.length === 0 ? line : `${line} ${toStamp}`
  }
  return r.goalReached ? fill(T.showed, { features: names(ready) }) : toStamp
}

/**
 * Before a playtest, over the Play button: the goal of the build in play, within its cap, and what a clean run stamps,
 * or why it stamps nothing yet. Null on the Baseplate, which has no goal, and once every feature of the build is
 * stamped (the dock counts them).
 */
export function goalLine(s: GameState): string | null {
  const cfg = buildOfTier(s.build.tier)
  if (cfg.goal.kind === 'none') return null
  const open = cfg.features.filter((f) => !s.build.features[f].stamped)
  if (open.length === 0) return null
  const ready = readyOf(s, open)
  const v = { how: howOf(cfg), cap: cfg.seconds }
  // verify-playtest-w3k-r1: Trail West promised its three stops over a filed stop card that holds the car at the first.
  const held = heldBy(s, cfg)
  if (held) return fill(T.beforeNothing, { ...v, why: fill(T.heldBefore, { bug: BUGS[held].name }) })
  if (ready.length > 0) return fill(T.before, { ...v, features: names(ready) })
  const why = notYet(s, open)
  return fill(T.beforeNothing, { ...v, why: why === T.fixFirst ? T.fixBefore : why })
}

/**
 * When the stream has less left than this build's longest playtest: the one line that says so. Play
 * still starts the test, and what it has earned when the stream ends is kept.
 */
export function lateLine(s: GameState): string | null {
  const left = Math.ceil(CLOCK.liveSec - s.clock.sec)
  const needs = longestTest(s.build.tier)
  return left < needs ? fill(T.late, { left, needs }) : null
}

/**
 * The night's line for a playtest the stream ended under today: that it kept what Esc would have, and what that was.
 * Null when no test was cut short today.
 */
export function nightLine(s: GameState): string | null {
  const r = s.build.lastTest
  if (!r || r.ended !== 'stream' || r.day !== s.clock.day) return null
  const build = buildOfTier(r.tier).title
  const what = [
    ...(r.stamped.length > 0 ? [fill(T.night.stamped, { features: names(r.stamped) })] : []),
    ...(r.found.length === 1 ? [T.night.filedOne] : r.found.length > 1 ? [fill(T.night.filed, { n: r.found.length })] : []),
  ]
  return what.length === 0 ? fill(T.night.none, { build }) : fill(T.night.kept, { build, what: what.join(', ') })
}

/** A filed bug that holds the car for good before this build's goal (builds carHolders), if one is on. */
const heldBy = (s: GameState, cfg: BuildConfig): BugId | undefined =>
  carHolders(cfg).find((b) => s.build.bugs[b] === 'known')

/** Features a clean playtest stamps now: complete, and no filed bug on them. */
const readyOf = (s: GameState, open: readonly FeatureId[]): FeatureId[] =>
  open.filter((f) => complete(s, f) && bugsOf(s, f, 'known').length === 0)

/** Why no feature is ready: filed bugs to fix, else the feature nearest done. */
function notYet(s: GameState, open: readonly FeatureId[]): string {
  if (open.some((f) => bugsOf(s, f, 'known').length > 0)) return T.fixFirst
  const nearest = open.reduce((a, f) => (share(s, f) > share(s, a) ? f : a))
  return fill(T.building, { feature: FEATURES[nearest].name, pct: Math.floor(100 * share(s, nearest)) })
}

/** The build's goal as an order: "Touch the green pad", "Score 2,000 points". */
function howOf(cfg: BuildConfig): string {
  const g = cfg.goal
  if (g.kind === 'none') return ''
  const need = g.kind === 'score' || g.kind === 'distance' ? g.target : g.kind === 'stops' ? g.count : 0
  return fill(T.how[g.kind], { need: num(need) })
}

const share = (s: GameState, f: FeatureId): number => s.build.features[f].done / FEATURES[f].points
