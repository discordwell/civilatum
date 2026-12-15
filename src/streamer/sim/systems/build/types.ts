// The build: VIBESLOP itself (SPEC 5, harness.md 2 and 12, builds.md 3 and 4). Build points fill fifteen features in
// tier bands, each feature carries polish and named bugs, playtests of the current tier's build find the bugs that
// testers cannot and stamp features clean, and publishing needs a stamp on every feature at the last tier.
import type { BugId, FeatureId, Moment as DriveMoment, PlaytestReport, Tier } from '../../../builds'

/**
 * Where a named bug stands. absent: never switched on. hidden: on, nobody knows. known: found (a Tester, a playtest),
 * waiting for a fix; it still shows in a playtest. fixed: off again.
 */
export type BugStatus = 'absent' | 'hidden' | 'known' | 'fixed'

export interface FeatureState {
  done: number // build points, 0..the feature's points
  polishSum: number // points x polish of the work that built it: polish is polishSum / done
  /** Expected hidden bugs from the harnesses' rates, less every bug found. The game shows it only as a word. */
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
  sec: number // seconds it has run
  moments: number // live moments the view has sent
  returned: BugId[] // bugs whose fix did not hold that showed again: "IT'S BACK"
}

export interface BuildDay {
  points: number
  filed: number // bugs found and filed (testers and playtests)
  fixed: number
  stamped: number
  playtests: number
  tierFrom: Tier
  tierTo: Tier
}

export interface BuildState {
  points: number // the sum of the features' done, 0..10,000
  tier: Tier
  features: Record<FeatureId, FeatureState>
  bugs: Record<BugId, BugStatus>
  /** Bugs whose fix did not hold: hidden again, and "IT'S BACK" the next time they show in a playtest. */
  back: BugId[]
  playtest: Playtest | null
  played: Tier[] // tiers whose build has been playtested: the first playtest of a tier is its first look
  published: boolean
  today: BuildDay
  yesterday: BuildDay | null
}

export type BuildAction =
  | { type: 'build/playtest' } // Play in the Roblox window: the current tier's build with the unfixed bugs on
  | { type: 'build/moment'; moment: DriveMoment } // something happened in the running playtest (the view, live)
  | { type: 'build/report'; report: PlaytestReport } // the playtest ended (goal, time, Esc): what it found and stamped
  | { type: 'build/publish' } // ship it: needs 10,000 points and every feature stamped

export type BuildEvent =
  | { type: 'build/landed'; feature: FeatureId; points: number } // build points reached a feature
  | { type: 'build/window' } // the first work landed: the Roblox window joins the desk with the Baseplate
  | { type: 'build/tier'; tier: Tier } // a new build: the Roblox window's title changes
  | { type: 'build/bug'; bug: BugId; status: BugStatus; was: BugStatus } // a bug changed status
  | { type: 'build/playtest'; tier: Tier; seed: number; bugs: BugId[] } // the view starts the engine with these
  // A playtest's result as filed. back: bugs whose fix did not hold, seen again.
  | { type: 'build/report'; found: BugId[]; stamped: FeatureId[]; back: BugId[] }
  | { type: 'build/published' }
  | { type: 'build/refused'; why: string } // a playtest or a publish the rules turn down, said in words

export interface BuildTypes {
  slice: BuildState
  action: BuildAction
  event: BuildEvent
}
