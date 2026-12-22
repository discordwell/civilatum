// The bench's one model of a desk for one pair of hands (build-bench-w3o): what the terminals, Fast and a harness do to
// the points a stream day and to the typing that takes the hands off the stream. Every number the bench prints about
// pace reads it: a lever's "about day N", "With today's changes", the top bar's live forecast, the terminals' line.
// Of the harness it reads only three of the bench's own gauges (the same seeded jobs): Speed, Cost and Hands. It rises
// with Speed, falls with Cost and with Hands, and does not read Bugs, so a change that makes every gauge better can
// never make the forecast later (play3-season: the Planner made Speed, Cost and Bugs better and the forecast three days
// later, with nothing to say that the Hands gauge was worse).
//
// Fitted from the scripted person (sim/person.ts, one pair of hands: person and personMic), not from the scripted
// players who type, spin and talk in the same second: notes/build-bench-w3o/grid.ts played each to the benches of days
// 2, 4 and 8 on seeds 4301-4312 and, from a copy of each bench, one day of every desk of 1 to 4 terminals, Regular or
// Fast, and seven harnesses (its own, one Builder, the Swarm, the Climbing Harness, the Chest Rig and both with the
// Swarm, each filled from its spell's recipe), the money topped up so that it never held a job: 2,279 desk-days on 72
// benches, guest days left out (fit4.py). And notes/fix-bench-w3o-r2/cgrid.ts did the same on seeds 4801-4808, days 4,
// 5, 7 and 8, for the Chest Rig with and without the Conductor on its head ring and the Swarm, 3 and 4 terminals,
// Regular or Fast: 1,342 desk-days more (cfit.py). Against each bench's own desk the model is off by 15% of a day's
// points on the first rows and 17% on the second (rms of the log), and of the desks that made 15% more or fewer points
// it has the direction of 99.7% and 99.2%. The Conductor made 1.22x the points of the same desk without it on the mean
// (1.08x on three terminals in Regular, 1.38x in Fast); the model says 1.27x (verify-bench-w3o-r2: the model as first
// fitted counted no hands at all for a Conductor and said 4.4x). Its error in days: notes/build-bench-w3o.md and
// notes/fix-bench-w3o-r2.md.
import { AGENTS, gauges } from '../../sim/systems/agents'
import type { Gauges } from '../../sim/systems/agents/measure'
import { STRAPS, harnessOf, peakAgents } from '../../sim/systems/agents'
import type { Harness } from '../../sim/systems/agents/types'
import { tokenPrice, workerCap } from '../../sim/systems/upgrades'
import type { GameState } from '../../sim/types'

/** What sets the desk's speed: the terminals, fast mode, the worker cap and the price, and the harness they run. */
export interface Setup {
  terms: number
  fast: boolean
  cap: number
  price: number
  h: Harness
  conductor: boolean
}

/**
 * The desk as it stands: the first terminal's harness stands for what the terminals run. A copy, never the live harness:
 * a card moved in a sleeve changes that harness in place (agents/slot), and the desk the day opened with must not move
 * with it (verify-bench-w3o-r1: the opening desk followed every card, so "With today's changes" never showed one).
 */
export function setupOf(s: GameState): Setup {
  const a = s.agents
  const live = harnessOf(s, a.terminals[0]?.chip ?? 1)
  const h = { ...live, slots: [...live.slots] }
  const conductor = h.head && a.cards.includes('conductor') && STRAPS[a.strap].head
  return { terms: a.terminals.length, fast: a.fast, cap: workerCap(s), price: tokenPrice(s), h, conductor }
}

/**
 * The model's numbers (cfit.py on both grids above; typing and stream from income.py on the first):
 * - The agents make no more than every terminal's jobs at the Speed gauge, and no more than the worker cap's agents
 *   can: the cap's agent-seconds a second over a point's, a point's agent-seconds read off the Cost gauge as its cost
 *   over what an agent-second costs on this desk. A person's terminals wait on the hands between jobs too; fitted, that
 *   wait is in the hands' limit, not here.
 * - `hands`: the hands feed at most this over (the Hands gauge plus `other`, seconds a point) points a second.
 * - `other`: seconds a point the hands give the build whatever the harness: the first prompt of each terminal, the
 *   playtests, the wait for a hand to come free. A Conductor takes the typing (its Hands gauge reads 0), not these.
 * - `n`: how the two limits meet: (agents^-n + hands^-n)^(-1/n), a soft minimum; near 1 each weighs on the other long
 *   before it is reached, as one pair of hands does that also talks, spins and answers chat.
 * - `typing`: the hands' typing a day is this times the day's points times the Hands gauge (the person types a prompt in
 *   9.8 s against the gauge's 8.6 and its steers and answers).
 * - `stream`: chat pays exp(-stream x more seconds typed a day) of what it paid:
 *   Gacha Gamblor sits idle and nobody talks while the hands type, so 33 more seconds a day cost a person a quarter of
 *   the day's income.
 */
export const HANDS_MODEL = { hands: 2.2217, other: 0.2553, n: 1.112, typing: 1.082, stream: 0.0093 } as const
// Fitted again when a build stage became three passes of 40 s and the worker cap's rung a lever (build-money-w3t,
// 2026-12-22, person and personMic, seeds 4301-4304, days 2, 4, 6 and 8, 1,149 desks against their bench's own): the log
// of a desk's points is off by 0.181 rms where the constants before it were off by 0.198, and the direction of the desks
// that made 15% more or fewer points is right on 99.9%.
// Fitted again, after a retune, by one command: npx tsx scripts/balance/bench-fit.ts (it plays the grid of desks and
// prints this line with its errors).
export type HandsModel = { [K in keyof typeof HANDS_MODEL]: number }

const measured = new Map<string, Gauges>()

/** One terminal's seeded jobs of the desk's harness: the bench's gauges (Panels useGauges), before any new-project boost. */
export function measure(x: Setup): Gauges {
  const cap = Math.min(x.cap, peakAgents(x.h)) // a cap wider than its widest stage changes nothing of one job
  const key = `${x.h.head}|${x.h.slots.join()}|${x.fast}|${cap}|${x.price}|${x.conductor}`
  let g = measured.get(key)
  if (!g) {
    g = gauges(x.h, { fast: x.fast, cap, price: x.price, conductor: x.conductor })
    if (measured.size > 300) measured.clear()
    measured.set(key, g)
  }
  return g
}

/** What an agent-second costs on this desk, before a harness's own share to coordinate. */
const agentSecond = (x: Setup): number =>
  AGENTS.workerSec * x.price * (x.fast ? AGENTS.fastCost : 1) * (x.conductor ? AGENTS.conductorCost : 1)

/** Points a second the worker cap's agents can make on this desk, read off the Cost gauge. */
const capRate = (x: Setup): number => (x.cap * agentSecond(x)) / Math.max(measure(x).costPerPoint, 1e-9)

/**
 * Points a second of the whole desk at full tilt, no hands counted: every terminal's jobs at the Speed gauge, as far as
 * the worker cap's agents go. What the money must carry when every terminal runs all day.
 */
export const agentsRate = (x: Setup): number => Math.min(x.terms * measure(x).perSec, capRate(x))

/** Whether the worker cap, not the terminals, stops the agents of this desk. */
export const capped = (x: Setup): boolean => capRate(x) < x.terms * measure(x).perSec

/** Of these jobs, how many the cap runs at once: its points against one terminal's. */
export const jobsTheCapRuns = (x: Setup): number => capRate(x) / Math.max(measure(x).perSec, 1e-9)

/**
 * Points a second the desk makes for one pair of hands, in the gauges' points (a ratio of two desks is what the bench
 * uses): the agents' limit and the hands' limit, met softly. A Conductor prompts itself, so its Hands gauge reads 0, and
 * the hands still give the build their other seconds a point (HANDS_MODEL.other).
 */
export function pointsPerSec(x: Setup, M: HandsModel = HANDS_MODEL): number {
  const agents = agentsRate(x)
  const hands = M.hands / (measure(x).handsPer1000 / 1000 + M.other)
  return (agents ** -M.n + hands ** -M.n) ** (-1 / M.n)
}

/** Desk `x` against desk `from`, in points a day for one pair of hands. */
export const paceRatio = (x: Setup, from: Setup): number => pointsPerSec(x) / Math.max(pointsPerSec(from), 1e-12)

/** Seconds a day the hands type on desk `x` while the desk `from` makes `perDay` points a day (the run's pace). */
export const typingOf = (x: Setup, from: Setup, perDay: number): number =>
  (HANDS_MODEL.typing * perDay * paceRatio(x, from) * measure(x).handsPer1000) / 1000

/** What chat pays with `more` seconds a day typed, against what it paid: the stream's share of the day's income. */
export const streamShare = (more: number): number => Math.exp(-HANDS_MODEL.stream * more)
