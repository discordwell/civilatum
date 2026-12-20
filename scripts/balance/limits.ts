// What holds the build back each live second (build-person-w3m): the hands, the money, the agents. Read off the state
// as a player would see it, every tick, by the season script (scripts/balance/streamer-season.ts) and the person's fit
// (scripts/balance/streamer-person.ts). It changes nothing: ticketFor, startCost and canAfford only read.
import { harnessOf, startCost, ticketFor } from '../../src/streamer/sim/systems/agents/jobs'
import type { Coder } from '../../src/streamer/sim/systems/agents/bot'
import { canAfford } from '../../src/streamer/sim/systems/money'
import type { GameState } from '../../src/streamer/sim/types'

export interface Limits {
  live: number // live seconds
  /** A ticket was ready, a terminal free and the money there to start it, but the hands were elsewhere. */
  hands: number
  /** A job waited for money, or a free terminal with a ticket could not pay to start: money that is not there. */
  money: number
  /** Every terminal had a job, none of them waiting for money: more terminals or agents would have built more. */
  agents: number
  play: number // a playtest ran
  interestSec: number // interest x seconds
}

export const noLimits = (): Limits => ({ live: 0, hands: 0, money: 0, agents: 0, play: 0, interestSec: 0 })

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
  let money = false
  for (const t of ts) {
    if (t.job) {
      if (t.job.wait === 'money') money = true
      continue
    }
    if (t.auto || ticketFor(s, t) === null) continue
    if (!canAfford(s, startCost(s, harnessOf(s, t.chip)), 'tokens')) money = true
    else if (coder.typing?.term !== t.id) hands = true
  }
  if (hands) l.hands += dt
  if (money) l.money += dt
  if (ts.every((t) => t.job !== null || t.auto) && !ts.some((t) => t.job?.wait === 'money')) l.agents += dt
}

/** Shares of the live seconds, in whole percent: hands / money / agents / playtest. */
export const limitShares = (l: Limits): string =>
  [l.hands, l.money, l.agents, l.play].map((v) => String(Math.round((100 * v) / Math.max(1, l.live))).padStart(2)).join('/')
