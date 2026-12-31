import type { State } from '../world/types'
import { end, glimpse, moment, reachGoal } from './core'
import { buildOfTier, onWorld } from './ladder'
import { nextRand } from './math'
import { blank } from './worldGame'
import type { BugId, BuildConfig, BuildId, Moment, PlaytestInput, Tier, WorldTest } from './types'

// What a playtest is likely to be, for a bot that plays whole runs with nobody watching: a season must not build an island
// for each. Drawn from the playtest's own seed, by what the autopilot's real playtests of the same game gave. The rows are
// measured, never guessed: likely.check.ts plays the real game and prints them. Measure again when a game has changed much.

/** The quickest or smallest tenth, the middle, the slowest or biggest tenth. */
export type Three = readonly [low: number, mid: number, high: number]
type Happens = Extract<Moment['kind'], 'fall' | 'save' | 'thunk' | 'crash' | 'trick' | 'nearMiss' | 'wow'>

export interface Likely {
  /** The share that reached the goal, at which second, and how long it went on after it. */
  made: number
  goal: Three
  linger: number
  need: number
  unit?: string
  /** What the stream was told: how often a minute, and how big it was. */
  told: Partial<Record<Happens, readonly [perMin: number, weight: number]>>
  /** Metres of a fall. */
  metres: Three
  /** With one bug on: how often it showed before the end, first at which second and how many times; the goal with it, and how much later. */
  bugs: Partial<Record<BugId, { shows: number; first: Three; times: number; made: number; late: number }>>
}

/** A bug this game has not got. */
export const NEVER = { shows: 0, first: [0, 0, 0] as Three, times: 0, made: 1, late: 0 }

// On 2026-12-28 and 29, while the games were still being built, over 6 to 40 seeds and 2 to 12 with each bug: a game with no bugs in
// its row had none yet, and is taken to show them as most do. On the island it is somebody who goes straight for the goal: the
// autopilot there only shows the place.
export const LIKELY: Partial<Record<BuildId, Likely>> = {
  // 12 seeds, and 6 with each bug, on 2026-12-29.
  trailWest: {
    made: 1, goal: [73, 74.6, 75.1], linger: 14.2, need: 572, unit: 'metres', metres: [0, 0, 0],
    told: { wow: [3.5, 4] },
    bugs: {
      fuelBackwards: { shows: 1, first: [0, 0, 0], times: 1, made: 1, late: 0 },
      stopEverySecond: { shows: 1, first: [9.3, 9.3, 9.3], times: 1, made: 0, late: 0 },
      riverFloor: { shows: 1, first: [24.8, 25, 25], times: 1, made: 1, late: 0 },
    },
  },
  // 30 seeds, and 8 with each bug, on 2026-12-28.
  carGame: {
    made: 1, goal: [35.6, 35.7, 35.8], linger: 7, need: 3, unit: 'green things', metres: [0, 0, 0],
    told: { wow: [8.4, 4] },
    bugs: {
      fallThrough: { shows: 1, first: [7.7, 7.7, 7.7], times: 6, made: 1, late: 7 },
      wheelsOff: { shows: 1, first: [2.2, 2.2, 2.2], times: 3, made: 1, late: 9 },
      hornStuck: { shows: 1, first: [1.4, 1.4, 1.4], times: 1, made: 1, late: 0 },
      steerInverted: { shows: 1, first: [9.2, 9.3, 9.3], times: 2, made: 1, late: 0 },
      cameraStuck: { shows: 1, first: [4.3, 4.3, 4.3], times: 1, made: 1, late: 0 },
      reverseOnly: { shows: 1, first: [1.7, 1.7, 1.7], times: 1, made: 1, late: 9 },
      hugeCar: { shows: 1, first: [1.4, 1.4, 1.4], times: 1, made: 1, late: 0 },
    },
  },
  coneRally: {
    made: 1, goal: [107.8, 110.9, 111.3], linger: 9, need: 3, unit: 'laps', metres: [0, 0, 0],
    told: { crash: [1.6, 3], wow: [4.6, 4] },
    bugs: {
      fallThrough: { shows: 1, first: [6.7, 6.7, 6.7], times: 27, made: 1, late: 119 },
      wheelsOff: { shows: 1, first: [4, 4, 4], times: 10, made: 1, late: 27 },
      hornStuck: { shows: 1, first: [4, 4, 4], times: 1, made: 1, late: 0 },
      steerInverted: { shows: 1, first: [4, 4, 4], times: 14, made: 1, late: 0 },
      cameraStuck: { shows: 1, first: [5, 5, 5], times: 3, made: 1, late: 0 },
      reverseOnly: { shows: 1, first: [4.6, 4.6, 4.6], times: 5, made: 1, late: 30 },
      hugeCar: { shows: 1, first: [4, 4, 4], times: 1, made: 1, late: 0 },
      gatesShuffled: { shows: 1, first: [14.6, 14.6, 14.6], times: 1, made: 0, late: 0 },
      iceRoad: { shows: 1, first: [18.7, 18.7, 18.7], times: 47, made: 1, late: 183 },
      treeTrampoline: { shows: 1, first: [19, 19, 19], times: 9, made: 1, late: 51 },
      timerHours: { shows: 1, first: [4, 4, 4], times: 1, made: 1, late: 0 },
      cloudsFall: { shows: 1, first: [4.5, 4.5, 4.5], times: 1, made: 1, late: 17 },
    },
  },
  // 40 seeds, and 12 with each bug, on 2026-12-28.
  flipLot: {
    made: 1, goal: [81.3, 81.3, 81.3], linger: 12.1, need: 3, unit: 'tens', metres: [0, 0, 0],
    told: { crash: [2.2, 4], trick: [4.4, 4], wow: [8.9, 4] },
    bugs: {
      fallThrough: { shows: 1, first: [17.7, 17.7, 17.7], times: 3, made: 1, late: 0 },
      wheelsOff: { shows: 1, first: [3.7, 3.7, 3.7], times: 5, made: 1, late: 3 },
      hornStuck: { shows: 1, first: [4, 4, 4], times: 3, made: 1, late: 0 },
      steerInverted: { shows: 1, first: [3.2, 3.2, 3.2], times: 7, made: 1, late: 0 },
      cameraStuck: { shows: 1, first: [7, 7, 7], times: 3, made: 1, late: 0 },
      reverseOnly: { shows: 1, first: [3, 3, 3], times: 12, made: 1, late: 4 },
      hugeCar: { shows: 1, first: [3, 3, 3], times: 4, made: 1, late: 0 },
      gatesShuffled: NEVER,
      iceRoad: { shows: 1, first: [16.7, 16.7, 16.7], times: 4, made: 1, late: 40 },
      treeTrampoline: NEVER,
      timerHours: NEVER,
      cloudsFall: NEVER,
      bounceDoubles: { shows: 1, first: [7.7, 7.7, 7.7], times: 5, made: 1, late: 31 },
      gravityQuits: { shows: 1, first: [9.2, 9.2, 9.2], times: 8, made: 1, late: 50 },
      spinForever: { shows: 1, first: [6.9, 6.9, 6.9], times: 10, made: 1, late: 117 },
      scoreNegative: { shows: 1, first: [6.1, 6.1, 6.1], times: 1, made: 1, late: 0 },
      everythingKickflip: { shows: 1, first: [6.1, 6.1, 6.1], times: 2, made: 1, late: 0 },
      landingExplodes: { shows: 1, first: [7.2, 7.2, 7.2], times: 10, made: 1, late: 0 },
    },
  },
  lastExit: {
    made: 1, goal: [102.6, 102.6, 102.6], linger: 18.2, need: 1500, unit: 'm', metres: [0, 0, 0],
    told: { save: [0.6, 2], crash: [0.6, 3], wow: [2.9, 4] },
    bugs: {
      fuelBackwards: NEVER,
      stopEverySecond: { shows: 1, first: [54, 54, 54], times: 1, made: 1, late: 32 },
      riverFloor: NEVER,
      fallThrough: { shows: 1, first: [6.7, 6.7, 6.7], times: 18, made: 1, late: 25 },
      wheelsOff: { shows: 1, first: [9.9, 9.9, 9.9], times: 9, made: 1, late: 34 },
      hornStuck: { shows: 1, first: [11.8, 11.8, 11.8], times: 2, made: 1, late: 0 },
      steerInverted: { shows: 1, first: [11.9, 11.9, 11.9], times: 11, made: 1, late: 0 },
      cameraStuck: { shows: 1, first: [14.1, 14.1, 14.1], times: 2, made: 1, late: 0 },
      reverseOnly: { shows: 1, first: [11.8, 11.8, 11.8], times: 2, made: 1, late: 37 },
      hugeCar: { shows: 1, first: [7.7, 7.7, 7.7], times: 1, made: 1, late: 0 },
      gatesShuffled: NEVER,
      iceRoad: { shows: 1, first: [22.8, 22.8, 22.8], times: 9, made: 1, late: 56 },
      treeTrampoline: { shows: 1, first: [81.2, 81.2, 81.2], times: 2, made: 1, late: 0 },
      timerHours: NEVER,
      cloudsFall: { shows: 1, first: [14.1, 14.1, 14.1], times: 2, made: 1, late: 57 },
      bounceDoubles: { shows: 1, first: [30, 30, 30], times: 11, made: 1, late: 33 },
      gravityQuits: NEVER,
      spinForever: NEVER,
      scoreNegative: NEVER,
      everythingKickflip: NEVER,
      landingExplodes: { shows: 1, first: [30, 30, 30], times: 2, made: 1, late: 0 },
      familyCubes: { shows: 1, first: [0, 0, 0], times: 1, made: 1, late: 0 },
      grandmaRoof: { shows: 1, first: [0, 0, 0], times: 1, made: 1, late: 0 },
      dogDriving: { shows: 1, first: [7.7, 7.7, 7.7], times: 1, made: 1, late: 8 },
      cargoYeet: { shows: 1, first: [12, 12, 12], times: 1, made: 1, late: 0 },
      familyInTrunk: { shows: 1, first: [7.7, 7.7, 7.7], times: 1, made: 1, late: 0 },
      tapeBall: { shows: 1, first: [26.7, 26.7, 26.7], times: 1, made: 1, late: 0 },
      fogWall: { shows: 1, first: [7.7, 7.7, 7.7], times: 2, made: 1, late: 0 },
      stormAhead: { shows: 1, first: [15.4, 15.4, 15.4], times: 2, made: 1, late: 19 },
      rainUp: { shows: 1, first: [0, 0, 0], times: 1, made: 1, late: 0 },
    },
  },
  mouseGame: {
    made: 1, goal: [35.1, 35.1, 35.1], linger: 6, need: 1, unit: 'green thing', metres: [0, 0, 0],
    told: { thunk: [1.7, 3], wow: [3.4, 4] },
    bugs: {
      cubeWheel: { shows: 1, first: [13.7, 13.7, 13.7], times: 1, made: 1, late: 24 },
      cheeseShrinks: { shows: 1, first: [25.3, 25.3, 25.3], times: 1, made: 1, late: 0 },
      mouseMissing: { shows: 1, first: [13.7, 13.7, 13.7], times: 1, made: 1, late: 0 },
      mouseWalks: { shows: 1, first: [13.7, 13.7, 13.7], times: 2, made: 1, late: 0 },
      mouseGiant: { shows: 1, first: [13.7, 13.7, 13.7], times: 1, made: 1, late: 0 },
    },
  },
  // 40 seeds, and 12 with each bug, on 2026-12-30: average hands go up the seven acts.
  bigCheeseBeta: {
    made: 1, goal: [77.1, 77.4, 87.8], linger: 3, need: 1, metres: [0, 0, 3.6],
    told: { fall: [0.3, 3], save: [4.6, 2], thunk: [2.3, 3], wow: [4.6, 4] },
    bugs: {
      cubeWheel: { shows: 1, first: [0, 0, 0], times: 1, made: 1, late: 21 },
      cheeseShrinks: { shows: 1, first: [8.4, 8.4, 8.4], times: 2, made: 1, late: 4 },
      mouseMissing: { shows: 1, first: [0, 0, 0], times: 1, made: 1, late: 0 },
      mouseWalks: { shows: 1, first: [3.1, 3.1, 3.1], times: 5, made: 0.92, late: 43 },
      mouseGiant: { shows: 1, first: [0, 0, 0], times: 1, made: 1, late: 0 },
      cannotFall: { shows: 1, first: [27.4, 28.1, 28.4], times: 5, made: 1, late: 5 },
      tipsAlone: { shows: 1, first: [2.3, 2.3, 2.3], times: 1, made: 1, late: 1 },
      jumpGone: { shows: 1, first: [6, 6, 6], times: 3, made: 1, late: 0 },
      moonJump: { shows: 1, first: [7, 7, 7], times: 1, made: 1, late: 25 },
      flamingos: { shows: 1, first: [5.8, 6.2, 6.5], times: 1, made: 1, late: 0 },
      carLoose: { shows: 1, first: [2.7, 2.7, 2.7], times: 4, made: 1, late: 22 },
    },
  },
  // 40 seeds, and 12 with each bug, on 2026-12-30.
  bigCheese: {
    made: 1, goal: [151.1, 162.8, 178.8], linger: 12.8, need: 1, metres: [0.2, 2.9, 6],
    told: { fall: [1, 3], save: [3.4, 2], thunk: [1.1, 3], wow: [3.9, 4] },
    bugs: {
      cubeWheel: { shows: 1, first: [0, 0, 0], times: 1, made: 1, late: 14 },
      cheeseShrinks: { shows: 1, first: [8.4, 8.4, 8.4], times: 5, made: 1, late: 8 },
      mouseMissing: { shows: 1, first: [0, 0, 0], times: 1, made: 1, late: 3 },
      mouseWalks: { shows: 1, first: [3.1, 3.1, 3.1], times: 2, made: 1, late: 0 },
      mouseGiant: { shows: 1, first: [0, 0, 0], times: 1, made: 1, late: 18 },
      cannotFall: { shows: 1, first: [27.4, 28.1, 28.4], times: 9, made: 1, late: 0 },
      tipsAlone: { shows: 1, first: [2.3, 2.3, 2.3], times: 7, made: 1, late: 37 },
      jumpGone: { shows: 1, first: [6, 6, 6], times: 9, made: 1, late: 14 },
      moonJump: { shows: 1, first: [7, 7, 7], times: 3, made: 1, late: 0 },
      flamingos: { shows: 1, first: [5.8, 6.2, 6.5], times: 2, made: 1, late: 1 },
      carLoose: { shows: 1, first: [2.7, 2.7, 2.7], times: 13, made: 1, late: 43 },
      controlsFlip: { shows: 1, first: [9.6, 9.6, 9.6], times: 1, made: 1, late: 16 },
      cameraInside: { shows: 1, first: [9.6, 9.6, 9.6], times: 1, made: 1, late: 3 },
      squeakLoop: { shows: 1, first: [0, 0, 0], times: 1, made: 1, late: 3 },
      oldBuildOpens: { shows: 1, first: [14.8, 14.8, 14.8], times: 1, made: 1, late: 3 },
      pauseSoftlock: { shows: 1, first: [14.8, 14.8, 14.8], times: 1, made: 1, late: 3 },
    },
  },
}

const rowOf = (tier: Tier): Likely => {
  const cfg = buildOfTier(tier)
  return LIKELY[cfg.id] ?? unmeasured(cfg)
}

/**
 * How long a playtest of this build lasts, in seconds of play: on an old engine its cap, on the open world's what nine in ten
 * stay under.
 */
export function lasts(tier: Tier): number {
  if (!onWorld(tier)) return buildOfTier(tier).seconds
  const { goal, linger } = rowOf(tier)
  return goal[2] + linger
}

/** A game nobody has measured yet. */
const unmeasured = ({ seconds }: BuildConfig): Likely => ({
  made: 1, goal: [0.4 * seconds, 0.5 * seconds, 0.7 * seconds], linger: 3, need: 1, told: {}, metres: [0, 1, 3], bugs: {},
})
const BUG = { shows: 0.9, first: [1, 4, 15] as Three, times: 2, made: 1, late: 0 }

/** The bot sees a bug, and a second later it is reported. */
const NOTICE = 1
/** With the goal out of reach it tries for so many times as long as a slow playtest takes. */
const STUCK = 1.25

export function likelyTest(input: PlaytestInput): WorldTest {
  const cfg = buildOfTier(input.tier)
  const of = rowOf(input.tier)
  const dice = { rng: input.seed }
  const from = ([low, mid, high]: Three): number => {
    const at = nextRand(dice) * 2
    return at < 1 ? low + (mid - low) * at : mid + (high - mid) * (at - 1)
  }
  const s: WorldTest = { ...blank(cfg, input), world: null as unknown as State }
  const events: { t: number; happen: () => void }[] = []
  let { made } = of
  let goal = from(of.goal)
  for (const bug of s.bugs) {
    const b = of.bugs[bug] ?? BUG
    made = Math.min(made, b.made)
    goal += b.late
    const t = from(b.first)
    if (nextRand(dice) >= b.shows) continue
    events.push({ t, happen: () => {
      glimpse(s, bug)
      s.seen[bug]!.episodes = b.times
    } })
    events.push({ t: t + NOTICE, happen: () => {
      s.found.push(bug)
      moment(s, { kind: 'filed', t: s.t, bug, weight: 1 })
    } })
  }
  // Who cannot get there sees it after a while, and stops.
  const reaches = nextRand(dice) < made
  const over = reaches ? goal + of.linger : of.goal[2] * STUCK
  if (reaches) events.push({ t: goal, happen: () => reachGoal(s) })
  const upTo = Math.min(goal, over)
  for (const [kind, [perMin, weight]] of Object.entries(of.told) as [Happens, readonly [number, number]][]) {
    const n = Math.floor((perMin * upTo) / 60 + nextRand(dice))
    for (let i = 0; i < n; i++) {
      const metres = Math.round(from(of.metres) * 10) / 10
      events.push({ t: nextRand(dice) * upTo, happen: () => happens(s, kind, weight, metres) })
    }
  }
  for (const { t, happen } of events.sort((a, b) => a.t - b.t)) {
    if (t >= over) break
    s.t = t
    happen()
  }
  s.t = over
  s.progress = { have: reaches ? of.need : Math.floor(of.need * nextRand(dice)), need: of.need, ...(of.unit && { unit: of.unit }) }
  end(s, reaches ? 'goal' : 'quit')
  return s
}

function happens(s: WorldTest, kind: Happens, weight: number, metres: number): void {
  const { t } = s
  if (kind === 'fall') {
    s.falls++
    s.longestFall = Math.max(s.longestFall, Math.round(metres))
    moment(s, { kind, t, metres, weight })
  } else if (kind === 'trick') moment(s, { kind, t, name: 'flip', points: 100, weight })
  else moment(s, { kind, t, weight })
}

/** What is likely to happen in the next `sec` seconds of it, for whoever plays it with no end in sight (sim/leisure.ts). */
export function likelyMoments(tier: Tier, dice: { rng: number }, sec: number): Moment[] {
  const of = buildOfTier(tier).id === 'alp' ? LIKELY.bigCheese! : rowOf(tier) // the alp has not been measured yet
  const out: Moment[] = []
  for (const [kind, [perMin, weight]] of Object.entries(of.told) as [Happens, readonly [number, number]][]) {
    if (nextRand(dice) >= (perMin * sec) / 60) continue
    const metres = Math.round(nextRand(dice) * of.metres[2] * 20) / 10
    if (kind === 'fall') out.push({ kind, t: 0, metres, weight })
    else if (kind === 'trick') out.push({ kind, t: 0, name: 'flip', points: 100, weight })
    else out.push({ kind, t: 0, weight })
  }
  return out
}
