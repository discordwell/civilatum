// The build: VIBESLOP itself. Build points fill sixteen features in tier bands, each feature carries polish and named
// bugs, playtests of the current tier's build find the bugs and stamp features clean. When the cheese arrives the car
// games are deleted, and publishing needs a stamp on every feature of the mouse's at the last tier.
import type { BugId, BuildId, Carried, EndBeat, EndReason, FeatureId, GoalProgress, Moment as DriveMoment, PlaytestReport, Tier } from '../../../builds'

/**
 * Where a named bug stands. absent: never switched on. hidden: on, nobody knows. known: found in a playtest,
 * waiting for a fix; it still shows in a playtest. fixed: off again.
 */
export type BugStatus = 'absent' | 'hidden' | 'known' | 'fixed'

export interface FeatureState {
  done: number // build points, 0..the feature's points
  polishSum: number // points x polish of the work that built it: polish is polishSum / done
  /** Expected hidden bugs from the work's rates, less every bug found. The game shows it only as a word. */
  riskEst: number
  stamped: boolean // a clean playtest at 100% with nothing known; anything found on it later takes the stamp away
  /** Clock seconds today of wrong turns landed and bugs filed: the last 120 s pick the prompt's register. */
  trouble: number[]
  praisedAt: number | null // clock sec of its last clean stamp: the prompt swings to praise for a while
}

/** A playtest under way: the view runs the build's engine with exactly these bugs on, and reports back. */
export interface Playtest {
  tier: Tier
  seed: number
  bugs: BugId[] // every unfixed bug the build can show
  known: BugId[] // of those, the ones filed before it began: the drive ends itself once nothing else is left to find
  sec: number // seconds it has run
  // What its moments have told so far, the way Esc would file it now: the stream can end before the report comes.
  showed: BugId[] // bugs that have shown (a gag)
  filed: BugId[] // bugs the player reported in time
  kept: FeatureId[] | null // what its goal stamped, once reached: the features none of whose bugs had shown
  moments: number // live moments the view has sent
  returned: BugId[] // bugs whose fix did not hold that showed again: "IT'S BACK"
  marks?: number // on the island: how often he has got somewhere in it
  passed?: { feature: FeatureId; at: number }[] // and what that has tested, at which second of the day
  goalAt?: number // the second of the day at which its goal was reached
  beat?: { beat: EndBeat; at: number } // where the ending of the last game is, and since when
}

/** Why a filed playtest ended: its drive's own end reason, or the stream ending under it ('stream'). */
export type TestEnd = EndReason | 'stream'

/**
 * A playtest as filed (play3-season: the box read "Playtest over. Nothing filed, nothing stamped." whether the storm
 * caught the car or the cap ran out 62 m short): why its drive ended, in the engine's terms, how far it got, and what
 * the sim filed and stamped from it. The Roblox window's report and a script read it.
 */
export interface TestResult {
  tier: Tier
  ended: TestEnd
  heldBy: BugId | null // the filed bug that held the car, when that ended it
  goalReached: boolean
  goalSec: number | null // seconds of driving when it reached the goal
  seconds: number // of driving
  progress: GoalProgress
  distance: number // metres: from home on the highway, driven elsewhere
  falls: number // times the car fell off the map, or the mouse off its cheese
  longestFall: number // metres, of the mouse's
  found: BugId[] // reported in it, one already filed too
  missed: BugId[] // showed in it and not filed (B was not pressed in time): what kept a feature from its stamp
  stamped: FeatureId[]
  back: BugId[] // fixes that did not hold, seen again
  ships: boolean // it tested the last there was to test: the game can be published
  next?: Tier // he left it because this one was ready, and has not given up
  day: number
  at: number // clock sec it was filed
}

/**
 * A new build on its way to the stream: its title waits for a breather, then has all of the stream for a few seconds. Until
 * it is up the desk shows the build before.
 */
export interface Arrival {
  tier: Tier
  from: Tier
  closed: number // the bugs that went with the car games, when the cheese comes with it
  at: number | null // clock sec its title came up; null while it waits
}

export interface BuildDay {
  points: number
  filed: number // bugs found and filed
  fixed: number
  stamped: number
  playtests: number
  tierFrom: Tier
  tierTo: Tier
  deleted: number | null // the day the car games went: the bugs that went with them
}

/** The second P: from here on the stream has the show, and then it goes dark (src/streamer/launch). */
export interface Launch {
  at: number // clock sec of the second P
  viewers: number // who watched him press it
  playing: number // who plays it by the end of the show
  wishlists: number // and what the shop says then: a round number
  reviews: number
  take: number | null // for how many seconds the show waited until he pressed Take it out; null: he has not
  release: number | null // and Release
  loads?: number | null // for how many seconds its upload hung at 97 until the last pictures of the show were there; null: it does; not there: they were (launch/timing.ts)
}

/** What the receipt of the run says about the game, counted as it happens. */
export interface BuildRun {
  fall: number // the longest, in metres
  bugs: number // found in playtests, one that came back again too
}

export interface BuildState {
  points: number // the sum of the features' done, 0..10,000
  tier: Tier
  features: Record<FeatureId, FeatureState>
  bugs: Record<BugId, BugStatus>
  /** Bugs whose fix did not hold: hidden again, and "IT'S BACK" the next time they show in a playtest. */
  back: BugId[]
  playtest: Playtest | null
  lastTest: TestResult | null // the last playtest filed
  played: Tier[] // tiers whose build has been playtested: the first playtest of a tier is its first look
  /** How often each tier's goal has been reached: the first time gets the green light, and the next round is another one. */
  reached: Partial<Record<Tier, number>>
  /** What each game of the open world wanted to have again in its next playtest: a best time. */
  memory: Partial<Record<BuildId, unknown>>
  hats: string[] // found on the island, from the bottom up: he has them on in every cheese game from then on
  /**
   * Where he last arrived on the island, when no goal ended that playtest: midnight or Esc takes him nowhere, and the next one
   * goes on from there.
   */
  stood: NonNullable<Carried['at']> | null
  arrival: Arrival | null
  opened: Tier // the newest build he has had on the stream: a newer one's tile asks for him
  launch: Launch | null // the game comes out: the show, and the card after it. Once he goes on it is null again (sim/afterwards.ts)
  run: BuildRun
  today: BuildDay
}

export type BuildAction =
  | { type: 'build/playtest' } // Play in the Roblox window: the current tier's build with the unfixed bugs on
  | { type: 'build/moment'; moment: DriveMoment } // something happened in the running playtest (the view, live)
  | { type: 'build/report'; report: PlaytestReport } // the playtest ended (goal, time, Esc): what it found and stamped
  | { type: 'build/publish'; loads?: true } // ship it: needs 10,000 points and every feature stamped. `loads`: the pictures of the show are not all there yet
  | { type: 'build/loaded' } // now they are
  | { type: 'build/press' } // the button in the show that follows (launch/timing.ts)

export type BuildEvent =
  | { type: 'build/landed'; feature: FeatureId; points: number; term?: number } // build points reached a feature, from that terminal
  | { type: 'build/window' } // the first work landed: the Roblox window joins the desk with the Baseplate
  | { type: 'build/tier'; tier: Tier } // the points of a new build are in
  | { type: 'build/title'; tier: Tier } // and its title is on the stream
  | { type: 'build/pivot'; closed: number } // the cheese arrived: the car games are deleted, with this many open bugs
  | { type: 'build/bug'; bug: BugId; status: BugStatus; was: BugStatus } // a bug changed status
  | { type: 'build/playtest'; tier: Tier; seed: number; bugs: BugId[] } // the view starts the engine with these
  // A playtest's result as filed (build.lastTest holds the rest). back: bugs whose fix did not hold, seen again.
  | { type: 'build/report'; found: BugId[]; stamped: FeatureId[]; back: BugId[]; ended: TestEnd }
  | { type: 'build/published' } // the second P: the score is taken, the show begins
  | { type: 'build/refused'; why: string } // a playtest or a publish the rules turn down, said in words

export interface BuildTypes {
  slice: BuildState
  action: BuildAction
  event: BuildEvent
}
