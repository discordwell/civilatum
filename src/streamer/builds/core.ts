import { BUGS } from './bugs'
import { BUILDS } from './ladder'
import type { Vec3 } from './math'
import type { BugId, BuildConfig, DriveState, EndReason, FeatureId, Moment, Toast } from './types'

// What every part of the engine shares: the tick, the build's config, the bug switches, and how a bug shows itself.

export const DT = 1 / 60
export const GRAVITY = 18
/** How long after a bug was last on screen a report still counts for it (SPEC 5: within 3 seconds). */
export const REPORT_WINDOW = 3
/** A bug off screen this long and back again is a new sighting, and a new gag for chat. */
const EPISODE_GAP = 1

export const configOf = (s: DriveState): BuildConfig => BUILDS[s.build]
export const has = (s: DriveState, f: FeatureId): boolean => configOf(s).features.includes(f)
export const on = (s: DriveState, bug: BugId): boolean => s.bugs.includes(bug)
/** fallThrough: every eight seconds the floor stops existing for a second and a half. */
export const floorGone = (s: DriveState): boolean =>
  on(s, 'fallThrough') && s.t >= s.glitch.floorGoneAt && (s.t - s.glitch.floorGoneAt) % 8 < 1.5

/** Seconds of driving so far. */
export const driveTime = (s: DriveState): number => (s.phase === 'drive' || s.phase === 'over' ? s.t - s.driveStart : 0)

/** Seconds after its goal that a drive with nothing left to find ends itself (engine closeWhenDone). */
export const GOAL_LINGER = 3
/** Seconds after a bug already filed takes hold of the car for good that the drive ends itself. */
export const HELD_LINGER = 2

/** Seconds a playtest may stand paused on top of its cap: the cap still counts while paused (engine capTime). */
export const PAUSE_SLACK = 30

/** Ticks since the drive began, in seconds, paused or not: what PAUSE_SLACK is measured against. */
export const ticksDriven = (s: DriveState): number => (s.phase === 'drive' || s.phase === 'over' ? (s.tick - s.driveStartTick) * DT : 0)

/**
 * The bug is on screen now. `hold` keeps it there for a while after an event (a trick named wrong stays readable for
 * as long as its toast). This is the only way a playtest learns a bug showed, so finding one always means "it showed
 * and you reacted".
 */
export function glimpse(s: DriveState, bug: BugId, at: Vec3, hold = 0): void {
  if (!on(s, bug)) return
  const g = s.seen[bug]
  const until = s.t + hold
  if (!g) {
    s.seen[bug] = { first: s.t, until, tick: s.tick, episodes: 1, at: [...at] }
    moment(s, { kind: 'gag', t: s.t, bug, weight: BUGS[bug].fun >= 0.8 ? 4 : 3 })
    return
  }
  if (s.t > g.until + EPISODE_GAP) {
    g.episodes++
    moment(s, { kind: 'gag', t: s.t, bug, weight: 1 })
  }
  g.until = Math.max(g.until, until)
  g.tick = s.tick
  g.at = [...at]
}

export function moment(s: DriveState, m: Moment): void {
  s.moments.push(m)
}

/** A line on the HUD for a moment. `extra.bugs` are the bugs the line gives away: each is on screen while it shows. */
export function toast(s: DriveState, text: string, extra: Omit<Toast, 't' | 'text'> = {}): void {
  s.toasts.push({ t: s.t, text, ...extra })
  if (s.toasts.length > 12) s.toasts.shift()
}

export function end(s: DriveState, why: EndReason): void {
  if (s.phase === 'over') return
  s.phase = 'over'
  s.endReason = why
  s.paused = false
  s.card = null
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
export function showedFeatures(s: DriveState): Set<FeatureId> {
  return new Set(s.bugs.filter((b) => s.seen[b]).map((b) => BUGS[b].feature))
}

/**
 * What the goal stamps, as the drive stands now: the features it kept (none of whose bugs had shown when it was
 * reached) that are stampable, less any whose bug the player filed after it (filed, a bug is known, and a feature with
 * a known bug carries no stamp). Empty before the goal. The simulation files the report by the same rule, so the
 * clock's "Stamps kept" is true of it (verify-playtest-w3k-r1: it said so over a build whose one open feature was 37%
 * built, and the test stamped nothing).
 */
export function goalStamps(s: DriveState): FeatureId[] {
  const filed = new Set(s.found.map((b) => BUGS[b].feature))
  return (s.kept ?? []).filter((f) => s.stampable.includes(f) && !filed.has(f))
}

/** Tell the drive what a clean goal stamps now: of `features`, those this build has. */
export function setStampable(s: DriveState, features: readonly FeatureId[]): void {
  s.stampable = configOf(s).features.filter((f) => features.includes(f))
}

/**
 * A reached goal is safe: its stamps are fixed the moment it is reached, so driving on to find bugs can only add to
 * what the test files (play3-season: nothing said a reached goal was safe, and a cleared Flip Lot ran on to its cap).
 */
export function reachGoal(s: DriveState): void {
  if (s.goalReached) return
  s.goalReached = true
  s.goalAt = driveTime(s)
  const showed = showedFeatures(s)
  s.kept = configOf(s).features.filter((f) => !showed.has(f))
  const goal = configOf(s).goal
  toast(s, goal.kind === 'reach' ? 'YOU WIN (probably)' : goal.kind === 'lap' ? 'LAP COMPLETE' : 'Goal reached')
  moment(s, { kind: 'goal', t: s.t, weight: 5 })
  if (goal.kind !== 'score' && goal.kind !== 'distance') end(s, 'goal')
}

/**
 * Bugs on screen at this moment. While the game is paused its clock stands still, so only what this tick still shows
 * counts: the frozen picture and HUD, but not the stuck sign the pause menu covers.
 */
export function bugsOnScreen(s: DriveState): BugId[] {
  return s.bugs.filter((b) => {
    const g = s.seen[b]
    return g !== undefined && s.t <= g.until && (!s.paused || g.tick === s.tick)
  })
}

/**
 * Bugs a report would file now: on screen, or on screen within the 3 seconds before it, and not reported yet. A report
 * made `late` seconds before it reached the drive (words heard: speech trails the voice) is timed from when it was made.
 */
export function reportable(s: DriveState, late = 0): BugId[] {
  return s.bugs.filter((b) => {
    const g = s.seen[b]
    return g !== undefined && !s.found.includes(b) && s.t - late <= g.until + REPORT_WINDOW
  })
}
