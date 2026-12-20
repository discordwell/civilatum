import { BUGS, namesBug } from './bugs'
import {
  PAUSE_SLACK,
  REPORT_WINDOW,
  bugsOnScreen,
  configOf,
  goalStamps,
  moment,
  reportable,
  setStampable,
  toast,
} from './core'
import { botInput, botWantsReport } from './bot'
import { TITLE_SECONDS, createDrive, step } from './engine'
import { distanceFromHome, goalProgress } from './hudText'
import { buildOfTier } from './ladder'
import { PACK_SECONDS } from './packing'
import type { BugId, DriveState, PlaytestInput, PlaytestReport, Tier } from './types'

// A playtest as a thing the player does (design/builds.md section 4): the current tier's build, with exactly the
// unfixed bugs switched on, driven until its goal, its cap or Esc. A bug counts as found only when the player reports
// it within 3 seconds of it being on screen, by a key, a click, a typed prompt or speech.

/** The bugs that can show in this tier's build: those of features it has. The rest stay hidden whatever you do. */
export function bugsThatCanShow(tier: Tier, bugs: readonly BugId[]): BugId[] {
  const features = buildOfTier(tier).features
  return bugs.filter((b) => features.includes(BUGS[b].feature))
}

export { bugsOnScreen, reportable }

/**
 * The most seconds a playtest of this tier takes when nobody pauses it: its title screen, its packing and its cap, as
 * createDrive starts them. A pause or a release's stop card stops the drive's clock, and the cap then allows
 * PAUSE_SLACK more.
 */
export function longestTest(tier: Tier): number {
  const cfg = buildOfTier(tier)
  const title = cfg.features.includes('menus') ? TITLE_SECONDS : 0
  const packing = cfg.features.includes('packing') ? PACK_SECONDS : 0
  return title + packing + cfg.seconds
}

/**
 * The most seconds a playtest of this tier can take, pauses included: longestTest, and PAUSE_SLACK more in a build
 * with menus, whose pause key and stop cards stop the drive's clock (verify-playtest-w3k-r2: Last Exit 1.0's late line
 * said "needs up to 156" of a test the cap lets run to 186).
 */
export function mostTest(tier: Tier): number {
  return longestTest(tier) + (buildOfTier(tier).features.includes('menus') ? PAUSE_SLACK : 0)
}

export function startPlaytest(input: PlaytestInput): DriveState {
  const s = createDrive(buildOfTier(input.tier).id, input.seed, input.bugs, input.known)
  if (input.stampable) setStampable(s, input.stampable)
  return s
}

/**
 * A playtest already on the road: the bot gets through the title and the packing out of sight, and what was said there
 * is not shown. For the Roblox window's autopilot between playtests, whose packing panel sat under the window's report
 * and dock (play-w3d); it then still said "Packed: Tent. Camping. in this?" and "Packed 8 things. Go!" for two seconds
 * after every playtest, for packing nobody saw (verify-builds2-w3e-r1).
 */
export function startOnTheRoad(input: PlaytestInput): DriveState {
  const s = startPlaytest(input)
  for (let i = 0; s.phase !== 'drive' && s.phase !== 'over' && i < 60 * 120; i++) step(s, botInput(s))
  s.toasts = []
  return s
}

/**
 * The player says something is broken: B, a click on the game, or words (a typed prompt, a recognised phrase). Words
 * narrow the report to the bugs they name. Returns the bugs filed; none means nothing broken was on screen, and chat
 * gets a small roast for it.
 */
export function reportBug(s: DriveState, words?: string): BugId[] {
  if (s.phase === 'over') return []
  const names = (b: BugId) => words === undefined || namesBug(words, b)
  const hit = reportable(s).filter(names)
  if (hit.length === 0) {
    // Pointing again at a bug already filed is not a false alarm; pointing at nothing is.
    const again = s.found.filter((b) => names(b) && s.t <= s.seen[b]!.until + REPORT_WINDOW)
    if (again.length > 0) {
      toast(s, `Already noted: ${BUGS[again[0]!].name}`)
      return []
    }
    toast(s, words === undefined ? 'Nothing broken there' : `Nothing like "${words.trim()}" broke just now`)
    moment(s, { kind: 'falseReport', t: s.t, weight: 1 })
    return []
  }
  return file(s, hit)
}

function file(s: DriveState, hit: BugId[]): BugId[] {
  for (const b of hit) {
    s.found.push(b)
    toast(s, `Bug noted: ${BUGS[b].name}`)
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
  s: DriveState,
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

/** What the playtest hands the simulation. Call it once the drive is over (or at any time, for a live readout). */
export function playtestReport(s: DriveState): PlaytestReport {
  const cfg = configOf(s)
  return {
    tier: cfg.tier,
    build: s.build,
    seed: s.seed,
    seconds: s.phase === 'drive' || s.phase === 'over' ? Math.round((s.t - s.driveStart) * 10) / 10 : 0,
    endReason: s.endReason ?? 'quit',
    heldBy: s.endReason === 'held' ? (s.closing?.bug ?? null) : null,
    goalReached: s.goalReached,
    goalSec: s.goalAt === null ? null : Math.round(s.goalAt * 10) / 10,
    stamped: goalStamps(s),
    distance: cfg.world === 'highway' ? distanceFromHome(s) : Math.round(s.stats.distance),
    progress: goalProgress(s),
    score: s.score,
    stats: { ...s.stats },
    bugs: s.bugs.map((id) => ({ id, sightings: s.seen[id]?.episodes ?? 0, found: s.found.includes(id) })),
    moments: s.moments.slice(),
  }
}

/**
 * A whole playtest with the bot at the wheel, reporting what it notices: for a simulation that plays with no person
 * and no screen. About 5,400 ticks for a 90 second build, tens of milliseconds.
 */
export function botPlaytest(input: PlaytestInput): PlaytestReport {
  const s = startPlaytest(input)
  // The cap is in drive time; title, packing and pauses come on top, so bound the ticks generously.
  for (let i = 0; i < 60 * 240 && s.phase !== 'over'; i++) {
    if (botWantsReport(s)) reportBug(s)
    step(s, botInput(s))
  }
  return playtestReport(s)
}
