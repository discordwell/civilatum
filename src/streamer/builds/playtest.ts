import { BUGS, namesBug } from './bugs'
import { REPORT_WINDOW, configOf, moment, toast } from './core'
import { createDrive } from './engine'
import { buildOfTier } from './ladder'
import type { BugId, DriveState, FeatureId, PlaytestInput, PlaytestReport, Tier } from './types'

// A playtest as a thing the player does (design/builds.md section 4): the current tier's build, with exactly the
// unfixed bugs switched on, driven until its goal, its cap or Esc. A bug counts as found only when the player reports
// it within 3 seconds of it being on screen, by a key, a click, a typed prompt or speech.

/** The bugs that can show in this tier's build: those of features it has. The rest stay hidden whatever you do. */
export function bugsThatCanShow(tier: Tier, bugs: readonly BugId[]): BugId[] {
  const features = buildOfTier(tier).features
  return bugs.filter((b) => features.includes(BUGS[b].feature))
}

export function startPlaytest(input: PlaytestInput): DriveState {
  return createDrive(buildOfTier(input.tier).id, input.seed, input.bugs)
}

/** Bugs on screen at this moment. */
export function bugsOnScreen(s: DriveState): BugId[] {
  return s.bugs.filter((b) => {
    const g = s.seen[b]
    return g !== undefined && s.t <= g.until
  })
}

/** Bugs a report would file now: on screen, or on screen within the last 3 seconds, and not reported yet. */
export function reportable(s: DriveState): BugId[] {
  return s.bugs.filter((b) => {
    const g = s.seen[b]
    return g !== undefined && !s.found.includes(b) && s.t <= g.until + REPORT_WINDOW
  })
}

/**
 * The player says something is broken: B, a click on the game, or words (a typed prompt, a recognised phrase). Words
 * narrow the report to the bugs they name. Returns the bugs filed; none means nothing broken was on screen, and chat
 * gets a small roast for it.
 */
export function reportBug(s: DriveState, words?: string): BugId[] {
  if (s.phase === 'over') return []
  const now = reportable(s)
  const hit = words === undefined ? now : now.filter((b) => namesBug(words, b))
  if (hit.length === 0) {
    toast(s, words === undefined ? 'Nothing broken there' : `Nothing like "${words.trim()}" broke just now`)
    moment(s, { kind: 'falseReport', t: s.t, weight: 1 })
    return []
  }
  for (const b of hit) {
    s.found.push(b)
    toast(s, `Bug noted: ${BUGS[b].name}`)
    moment(s, { kind: 'filed', t: s.t, bug: b, weight: 1 })
  }
  return hit
}

/** What the playtest hands the simulation. Call it once the drive is over (or at any time, for a live readout). */
export function playtestReport(s: DriveState): PlaytestReport {
  const cfg = configOf(s)
  const showed = new Set<FeatureId>(s.bugs.filter((b) => s.seen[b]).map((b) => BUGS[b].feature))
  return {
    tier: cfg.tier,
    build: s.build,
    seed: s.seed,
    seconds: s.phase === 'drive' || s.phase === 'over' ? Math.round((s.t - s.driveStart) * 10) / 10 : 0,
    endReason: s.endReason ?? 'quit',
    goalReached: s.goalReached,
    stamped: s.goalReached ? cfg.features.filter((f) => !showed.has(f)) : [],
    distance: Math.round(s.stats.distance),
    score: s.score,
    stats: { ...s.stats },
    bugs: s.bugs.map((id) => ({ id, sightings: s.seen[id]?.episodes ?? 0, found: s.found.includes(id) })),
    moments: s.moments.slice(),
  }
}
