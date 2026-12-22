// What holds the build back each live second (build-person-w3m): the hands, the money, the agents. Read off the state
// as a player would see it, every tick, by the season script (scripts/balance/streamer-season.ts) and the person's fit
// (scripts/balance/streamer-person.ts). It changes nothing: ticketFor, startCost and canAfford only read.
//
// Money is counted two ways, under two names (build-personfix-w3o), and `moneyStop` is not `moneyShort`:
// - money stopped the build (`moneyStop`): a job waited for money, or a free terminal's ticket could not pay to start.
//   Nothing ran there that could have.
// - money was short (`moneyShort`): stopped, or the bot ran smaller than it wanted for want of money, keeping out of
//   fast mode (`moneyFast`: Coder.heldFast) or running a smaller harness than its biggest swarm (`moneyLean`:
//   Coder.lean), or, for a player who follows the bench, every terminal was busy and the lever that would have built
//   more, the one the bench named, costs more than there is (`moneyLever`: Coder.heldLever). It counted every second of
//   such a day until fix-money-w3t-r1, the seconds the hands were late in too. This is agents/bot.ts moneyHolds(),
//   second for second; the season script's money-short days (`shortDays`) count the days it held a quarter of the
//   stream. The sketch profiles' codeActions sets heldFast and lean, and sim/person.ts by the person's own rules (fast
//   mode from its bench, the swarm at each prompt): for person and personMic, whose style wants neither, short is stop;
//   for personBest it is not (fix-personfix-w3o-r1).
//
// Shares of seconds say what was so, not what it cost: turn the price of agent time and then the speed of the hands
// (scripts/balance/streamer-money.ts ask) and see which moves the day of publishing more.
import { harnessOf, startCost, ticketFor } from '../../src/streamer/sim/systems/agents/jobs'
import type { Coder } from '../../src/streamer/sim/systems/agents/bot'
import { canAfford } from '../../src/streamer/sim/systems/money'
import type { GameState } from '../../src/streamer/sim/types'

export interface Limits {
  live: number // live seconds
  /** A ticket was ready, a terminal free and the money there to start it, but the hands were elsewhere. */
  hands: number
  /** Money stopped the build: a job waited for money, or a free terminal with a ticket could not pay to start. */
  moneyStop: number
  /** Not stopped, but the bot kept out of fast mode it wanted because the money could not carry it (Coder.heldFast). */
  moneyFast: number
  /** Neither, but a terminal ran a smaller harness than the biggest swarm it wanted, for want of money (Coder.lean). */
  moneyLean: number
  /** None of these, every terminal busy, and the lever the bench named needs more than there is (Coder.heldLever). */
  moneyLever: number
  /** Every terminal had a job, none of them waiting for money: more agents would have built more, and none was named. */
  agents: number
  play: number // a playtest ran
  interestSec: number // interest x seconds
}

export const noLimits = (): Limits => ({
  live: 0,
  hands: 0,
  moneyStop: 0,
  moneyFast: 0,
  moneyLean: 0,
  moneyLever: 0,
  agents: 0,
  play: 0,
  interestSec: 0,
})

/** Seconds money was short: it stopped the build or the bot ran smaller for it (agents/bot.ts moneyHolds). */
export const moneyShort = (l: Limits): number => l.moneyStop + l.moneyFast + l.moneyLean + l.moneyLever

export function addLimits(into: Limits, x: Limits): void {
  for (const k of Object.keys(into) as (keyof Limits)[]) into[k] += x[k]
}

/** Count this tick. `coder` says which terminal the hands are typing in (bot.coder.typing), if any. */
export function tickLimits(l: Limits, s: GameState, coder: Coder, dt: number): void {
  l.live += dt
  l.interestSec += s.audience.interest * dt
  if (s.build.playtest) l.play += dt
  const ts = s.agents.terminals
  let hands = false
  let stop = false
  let lean = false
  for (const t of ts) {
    if (t.job) {
      if (t.job.wait === 'money') stop = true
      else if (t.job.chip === coder.lean[t.id]) lean = true
      continue
    }
    if (t.auto || ticketFor(s, t) === null) continue
    if (!canAfford(s, startCost(s, harnessOf(s, t.chip)), 'tokens')) stop = true
    else if (coder.typing?.term !== t.id) hands = true
  }
  if (hands) l.hands += dt
  if (stop) l.moneyStop += dt
  else if (coder.heldFast) l.moneyFast += dt
  else if (lean) l.moneyLean += dt
  if (ts.every((t) => t.job !== null || t.auto) && !stop) {
    if (coder.heldLever && !coder.heldFast && !lean) l.moneyLever += dt
    else l.agents += dt
  }
}

/** Shares of the live seconds, in whole percent: hands / money stopped / agents / playtest. */
export const limitShares = (l: Limits): string =>
  [l.hands, l.moneyStop, l.agents, l.play].map((v) => String(Math.round((100 * v) / Math.max(1, l.live))).padStart(2)).join('/')
