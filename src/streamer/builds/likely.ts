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

/** The game has not got it. */
export const NEVER = { shows: 0, first: [0, 0, 0] as Three, times: 0, made: 1, late: 0 }

export const LIKELY: Partial<Record<BuildId, Likely>> = {
  // Over 40 seeds and 12 with each bug, round 1; the later rounds take as long.
  trailWest: {
    made: 1, goal: [80.3, 82.3, 83.3], linger: 11, need: 572, unit: 'metres', metres: [0, 0, 0],
    told: { crash: [0.6, 3], wow: [3.9, 4] },
    bugs: {
      fuelBackwards: { shows: 1, first: [0, 0, 0], times: 1, made: 1, late: 0 },
      stopEverySecond: { shows: 1, first: [10.9, 12.8, 12.8], times: 1, made: 0, late: 0 },
      riverFloor: { shows: 1, first: [27.8, 31.3, 31.3], times: 1, made: 1, late: 0 },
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
