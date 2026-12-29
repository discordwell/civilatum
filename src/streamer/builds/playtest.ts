import { botInput } from './bot'
import { BUGS, namesBug } from './bugs'
import {
  DT,
  REPORT_WINDOW,
  bugsOnScreen,
  configOf,
  driveTime,
  end,
  goalStamps,
  moment,
  mayLeave,
  reportable,
  setStampable,
  toast,
} from './core'
import { createDrive, step as stepDrive } from './engine'
import { distanceFromHome, goalProgress } from './hudText'
import { BUILDS, buildOfTier, isMouse, onWorld } from './ladder'
import { likelyTest } from './likely'
import { botClimb, climbProgress, createClimb, endClimb, longestFall, stepClimb } from './mouse'
import { PACK_SECONDS } from './packing'
import { NO_INPUT } from './types'
import type {
  BugId,
  CarConfig,
  DriveState,
  MouseConfig,
  MouseState,
  PlayState,
  PlaytestInput,
  PlaytestReport,
  TestState,
  Tier,
  WorldTest,
} from './types'

// A playtest as a thing the player does: the current tier's build, with exactly the unfixed bugs switched on, played
// until its goal, its cap or Esc. A bug counts as found only when the player reports it within 3 seconds of it being on
// screen, by a key, a click, a typed prompt or speech. This is the one door to every game: the car prototypes' engine
// (engine.ts), the climb (mouse.ts), and the open world's (worldGame.ts), which is loaded when it is wanted, so that a
// playtest of it is begun and stepped where it was loaded (WorldGameView.tsx) and only read here.

/** The bugs that can show in this tier's build: those of features it has. The rest stay hidden whatever you do. */
export function bugsThatCanShow(tier: Tier, bugs: readonly BugId[]): BugId[] {
  const features = buildOfTier(tier).features
  return bugs.filter((b) => features.includes(BUGS[b].feature))
}

export { bugsOnScreen, mayLeave, reportable }

/** The most seconds the autopilot's playtest of this tier takes: its packing and its cap. */
export function longestTest(tier: Tier): number {
  const cfg = buildOfTier(tier)
  return (cfg.features.includes('packing') ? PACK_SECONDS : 0) + cfg.seconds
}

export const isClimb = (s: PlayState): s is MouseState => 'roll' in s
export const isWorld = (s: PlayState): s is WorldTest => 'world' in s

export function startDrive(cfg: CarConfig, input: PlaytestInput): DriveState {
  return ready(createDrive(cfg.id, input.seed, input.bugs, input.known), input)
}

export function startClimb(cfg: MouseConfig, input: PlaytestInput): MouseState {
  return ready(createClimb(cfg, input.seed, input.bugs, input.known), input)
}

/** A playtest of a build that runs on its old engine. */
export function startPlaytest(input: PlaytestInput): DriveState | MouseState {
  const cfg = buildOfTier(input.tier)
  return isMouse(cfg) ? startClimb(cfg, input) : startDrive(cfg, input)
}

function ready<S extends TestState>(s: S, input: PlaytestInput): S {
  if (input.stampable) setStampable(s, input.stampable)
  return s
}

/** One tick with nobody at the window: the bot plays, or no key is down. */
export function stepAlone(s: DriveState | MouseState, bot: boolean): void {
  if (isClimb(s)) stepClimb(s, bot ? botClimb(s) : {})
  else stepDrive(s, bot ? botInput(s) : NO_INPUT)
}

/** The playtest is over before its goal or cap: Esc, or the window closed. */
export const quit = (s: PlayState): void => (isClimb(s) ? endClimb(s, 'quit') : end(s, 'quit'))

/**
 * A drive already on the road: the bot gets through the packing out of sight, and what was said there is not shown. For
 * the Roblox window's autopilot between playtests, whose packing panel sat under the window's report and dock
 * (play-w3d); it then still said "Packed: Tent. Camping. in this?" and "Packed 8 things. Go!" for two seconds after
 * every playtest, for packing nobody saw (verify-builds2-w3e-r1).
 */
export function onTheRoad(s: DriveState): DriveState {
  for (let i = 0; s.phase === 'pack' && i < 60 * 120; i++) stepDrive(s, botInput(s))
  s.toasts = []
  return s
}

/** A player who notices things: report a bug once it has been on screen for a second. */
export function botWantsReport(s: TestState): boolean {
  return reportable(s).some((b) => {
    const g = s.seen[b]!
    return s.t - g.first >= 1 || s.t > g.until
  })
}

/**
 * The player says something is broken: B, a click on the game, or words (a typed prompt, a recognised phrase). Words
 * narrow the report to the bugs they name. Returns the bugs filed; none means nothing broken was on screen, and chat
 * gets a small roast for it.
 */
export function reportBug(s: TestState, words?: string): BugId[] {
  if (s.phase === 'over') return []
  const names = (b: BugId) => words === undefined || namesBug(words, b)
  const hit = reportable(s).filter(names)
  if (hit.length === 0) {
    // Pointing again at a bug already filed is not a false alarm; pointing at nothing is.
    const again = s.found.some((b) => names(b) && s.t <= s.seen[b]!.until + REPORT_WINDOW)
    if (!again) moment(s, { kind: 'falseReport', t: s.t, weight: 1 })
    return []
  }
  return file(s, hit)
}

function file(s: TestState, hit: BugId[]): BugId[] {
  for (const b of hit) {
    s.found.push(b)
    moment(s, { kind: 'filed', t: s.t, bug: b, weight: 1 })
  }
  return hit
}

/** Words that report whatever broke on screen, as B does. */
const CUES = ['bug', 'bugged', 'buggy', 'broken', 'glitch', 'glitched']

/**
 * Words the player said or typed during a playtest (SPEC 5: "by a key, a click, a typed prompt or (with speech) by
 * saying it"): they file the bugs on screen, or there within REPORT_WINDOW, that they name, or with a cue word ("bug",
 * "broken") every one, as B does. `key` puts a word in the form the words came in (speech arrives as sound keys), and
 * the bugs' stems go through it too. Talk that names nothing on screen files nothing and is no false report: a
 * streamer talks all the time (play-w3f: only the builds part page passed words to a report). Words that come up to
 * `late` seconds after they were said (speech) are judged from then: the 3 s are the player's, not the recognizer's
 * (verify-playfix-w3g-r2: a bug named 2 s after it left the screen arrived past its 3 s and filed nothing).
 */
export function wordsReport(
  s: TestState,
  words: readonly string[],
  key: (w: string) => string = lower,
  late = 0,
): BugId[] {
  if (s.phase === 'over') return []
  const said = ` ${words.map(key).filter((w) => w.length > 0).join(' ')} `
  const says = (stem: string) => said.includes(` ${stem.split(/\s+/).map(key).join(' ')}`)
  const now = reportable(s, late)
  const named = now.filter((b) => BUGS[b].words.some(says))
  if (named.length > 0) return file(s, named)
  return CUES.some((c) => said.includes(` ${key(c)} `)) ? file(s, now) : []
}

const lower = (w: string): string => w.toLowerCase().replace(/[^a-z0-9'/]/g, '')

type How = Pick<PlaytestReport, 'distance' | 'progress' | 'score' | 'falls' | 'longestFall'>

function howItWent(s: PlayState): How {
  if (isWorld(s)) return { distance: 0, progress: s.progress, score: 0, falls: s.falls, longestFall: s.longestFall }
  if (isClimb(s)) {
    const progress = climbProgress(s)
    return { distance: progress.have, progress, score: 0, falls: s.roll.falls.length, longestFall: longestFall(s) }
  }
  return {
    distance: configOf(s).world === 'highway' ? distanceFromHome(s) : Math.round(s.stats.distance),
    progress: goalProgress(s),
    score: s.score,
    falls: s.stats.falls,
    longestFall: 0,
  }
}

/** What the playtest hands the simulation. Call it once it is over (or at any time, for a live readout). */
export function playtestReport(s: PlayState): PlaytestReport {
  return {
    tier: BUILDS[s.build].tier,
    build: s.build,
    seed: s.seed,
    seconds: Math.round(driveTime(s) * 10) / 10,
    endReason: s.endReason ?? 'quit',
    heldBy: s.endReason === 'held' ? (s.closing?.bug ?? null) : null,
    goalReached: s.goalReached,
    goalSec: s.goalAt === null ? null : Math.round(s.goalAt * 10) / 10,
    stamped: goalStamps(s),
    ...howItWent(s),
    bugs: s.bugs.map((id) => ({ id, sightings: s.seen[id]?.episodes ?? 0, found: s.found.includes(id) })),
    moments: s.moments.slice(),
  }
}

/**
 * A whole playtest with the bot at the keys, reporting what it notices: for a simulation that plays with no person and
 * no screen. Up to 14,400 ticks for the longest build, tens of milliseconds; and where an island would have to be built
 * first, what one is likely to be.
 */
export function botPlaytest(input: PlaytestInput): PlaytestReport {
  if (onWorld(input.tier)) return playtestReport(likelyTest(input))
  const s = startPlaytest(input)
  // Its cap ends it, and a goal reached in the last second lingers a little longer.
  for (let i = 0; i < (longestTest(input.tier) + 60) / DT && s.phase !== 'over'; i++) {
    if (botWantsReport(s)) reportBug(s)
    stepAlone(s, true)
  }
  return playtestReport(s)
}
