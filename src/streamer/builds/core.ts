import { BUGS, BUG_IDS } from './bugs'
import { BUILDS } from './ladder'
import type { BugId, BuildConfig, BuildId, CarConfig, DriveState, EndReason, FeatureId, Moment, TestState, Toast } from './types'

// What a playtest is, whichever game it runs: the tick, the build's config, the bug switches, how a bug shows itself, and
// what a goal stamps.

export const DT = 1 / 60
export const GRAVITY = 18
/** How long after a bug was last on screen a report still counts for it (SPEC 5: within 3 seconds). */
export const REPORT_WINDOW = 3
/** A bug off screen this long and back again is a new sighting, and a new gag for chat. */
const EPISODE_GAP = 1

export function configOf(s: DriveState): CarConfig
export function configOf(s: TestState): BuildConfig
export function configOf(s: TestState): BuildConfig {
  return BUILDS[s.build]
}
export const has = (s: TestState, f: FeatureId): boolean => configOf(s).features.includes(f)
export const on = (s: TestState, bug: BugId): boolean => s.bugs.includes(bug)
/** There is something to drive: every prototype but the Baseplate. */
export const hasCar = (s: DriveState): boolean => configOf(s).look.car !== 'none'
/** fallThrough: every eight seconds the floor stops existing for a second and a half. */
export const floorGone = (s: DriveState): boolean =>
  on(s, 'fallThrough') && s.t >= s.glitch.floorGoneAt && (s.t - s.glitch.floorGoneAt) % 8 < 1.5

/** A playtest of this build as it starts, before its game adds its own state. */
export function newTest<B extends BuildId>(
  build: B,
  seed: number,
  bugs: readonly BugId[],
  known: readonly BugId[],
): TestState & { build: B } {
  const { features } = BUILDS[build]
  // In table order, without repeats, and only bugs whose feature this build has: nothing else can show.
  const own = BUG_IDS.filter((b) => bugs.includes(b) && features.includes(BUGS[b].feature))
  return {
    build,
    bugs: own,
    seed,
    tick: 0,
    t: 0,
    phase: 'drive',
    driveStart: 0,
    seen: {},
    found: [],
    known: own.filter((b) => known.includes(b)),
    moments: [],
    toasts: [],
    goalReached: false,
    goalAt: null,
    kept: null,
    stampable: [...features],
    closing: null,
    endReason: null,
  }
}

/** Seconds of play so far. */
export const driveTime = (s: TestState): number => (s.phase === 'drive' || s.phase === 'over' ? s.t - s.driveStart : 0)

/** Seconds after its goal that a drive with nothing left to find ends itself (engine closeWhenDone). */
export const GOAL_LINGER = 3
/** A game goes on after its goal, for its ending. Whoever has seen that need not sit through it: from here on Enter ends it. */
export const mayLeave = (s: TestState): boolean => s.phase === 'drive' && s.closing !== null && !s.closing.runs && s.goalReached && s.goalAt !== null && s.t - s.goalAt > 2.5
/** Seconds after a bug already filed takes hold of the car for good that the drive ends itself. */
export const HELD_LINGER = 2

/**
 * The bug is on screen now. `hold` keeps it there for a while after an event (a trick named wrong stays readable for
 * as long as its toast). This is the only way a playtest learns a bug showed, so finding one always means "it showed
 * and you reacted".
 */
export function glimpse(s: TestState, bug: BugId, hold = 0): void {
  if (!on(s, bug)) return
  const g = s.seen[bug]
  const until = s.t + hold
  if (!g) {
    s.seen[bug] = { first: s.t, until, episodes: 1 }
    moment(s, { kind: 'gag', t: s.t, bug, weight: BUGS[bug].fun >= 0.8 ? 4 : 3 })
    return
  }
  if (s.t > g.until + EPISODE_GAP) {
    g.episodes++
    moment(s, { kind: 'gag', t: s.t, bug, weight: 1 })
  }
  g.until = Math.max(g.until, until)
}

export function moment(s: TestState, m: Moment): void {
  s.moments.push(m)
}

/** A line on the HUD for a moment. `extra.bugs` are the bugs the line gives away: each is on screen while it shows. */
export function toast(s: TestState, text: string, extra: Omit<Toast, 't' | 'text'> = {}): void {
  s.toasts.push({ t: s.t, text, ...extra })
  if (s.toasts.length > 12) s.toasts.shift()
}

export function end(s: TestState, why: EndReason): void {
  if (s.phase === 'over') return
  s.phase = 'over'
  s.endReason = why
  const words: Record<EndReason, string> = {
    time: s.build === 'baseplate' ? 'There is nothing to play yet' : 'Time',
    goal: 'Finished',
    fuel: 'Out of gas',
    storm: 'The storm caught you',
    quit: 'Quit',
    held: 'Test done',
  }
  toast(s, words[why])
  if (s.build === 'baseplate') moment(s, { kind: 'emptyBaseplate', t: s.t, weight: 1 })
}

/** Features of the build one of whose bugs has shown in this drive: a goal stamps none of them. */
export function showedFeatures(s: TestState): Set<FeatureId> {
  return new Set(s.bugs.filter((b) => s.seen[b]).map((b) => BUGS[b].feature))
}

/**
 * What the goal stamps, as the drive stands now: the features it kept (none of whose bugs had shown when it was
 * reached) that are stampable, less any whose bug the player filed after it (filed, a bug is known, and a feature with
 * a known bug carries no stamp). Empty before the goal. The simulation files the report by the same rule.
 */
export function goalStamps(s: TestState): FeatureId[] {
  const filed = new Set(s.found.map((b) => BUGS[b].feature))
  return (s.kept ?? []).filter((f) => s.stampable.includes(f) && !filed.has(f))
}

/** What reaching the goal now would stamp; after it, what it did. */
export const wouldStamp = (s: TestState): FeatureId[] => {
  if (s.goalReached) return goalStamps(s)
  const showed = showedFeatures(s)
  return s.stampable.filter((f) => !showed.has(f))
}

/** Tell the drive what a clean goal stamps now: of `features`, those this build has. */
export function setStampable(s: TestState, features: readonly FeatureId[]): void {
  s.stampable = configOf(s).features.filter((f) => features.includes(f))
}

/**
 * A reached goal is safe: its stamps are fixed the moment it is reached, so driving on to find bugs can only add to
 * what the test files (play3-season: nothing said a reached goal was safe, and a cleared Flip Lot ran on to its cap).
 */
export function reachGoal(s: TestState): void {
  if (s.goalReached) return
  s.goalReached = true
  s.goalAt = driveTime(s)
  const showed = showedFeatures(s)
  s.kept = configOf(s).features.filter((f) => !showed.has(f))
  moment(s, { kind: 'goal', t: s.t, weight: 5 })
}

/** A car prototype's goal, which ends three of them. */
export function crossLine(s: DriveState): void {
  if (s.goalReached) return
  const { kind } = configOf(s).goal
  // The playtest's clock says that the goal is reached; these two builds have a word of their own for it.
  if (kind === 'reach') toast(s, 'YOU WIN (probably)')
  if (kind === 'lap') toast(s, 'LAP COMPLETE')
  reachGoal(s)
  if (kind === 'reach' || kind === 'lap' || kind === 'stops') end(s, 'goal')
}

/** Bugs on screen at this moment. */
export function bugsOnScreen(s: TestState): BugId[] {
  return s.bugs.filter((b) => {
    const g = s.seen[b]
    return g !== undefined && s.t <= g.until
  })
}

/**
 * Bugs a report would file now: on screen, or on screen within the 3 seconds before it, and not reported yet. A report
 * made `late` seconds before it reached the drive (words heard: speech trails the voice) is timed from when it was made.
 */
export function reportable(s: TestState, late = 0): BugId[] {
  return s.bugs.filter((b) => {
    const g = s.seen[b]
    return g !== undefined && !s.found.includes(b) && s.t - late <= g.until + REPORT_WINDOW
  })
}
