// What holds the build back each live second: the hands, the money, or every terminal being busy. Read off the state as a
// player would see it, every tick, by the season script (scripts/balance/streamer-season.ts), the money script and the
// person's fit (scripts/balance/streamer-person.ts). It changes nothing: ticketFor, startCost and canAfford only read.
//
// Money is counted two ways: it stopped the build (`moneyStop`: a job was on hold, or a free terminal's ticket could not
// pay to start), and it was short (`moneyShort`: stopped, or the bot kept out of Fast because the money could not carry
// it, Coder.heldFast). The second is agents/bot.ts moneyHolds(), second for second.
//
// Shares of seconds say what was so, not what it cost: turn the price of agent time and then the speed of the hands
// (scripts/balance/streamer-money.ts ask) and see which moves the day of publishing more.
import { startCost, ticketFor } from '../../src/streamer/sim/systems/agents/jobs'
import type { Coder } from '../../src/streamer/sim/systems/agents/bot'
import { canAfford } from '../../src/streamer/sim/systems/money'
import type { GameState } from '../../src/streamer/sim/types'

export interface Limits {
  live: number // live seconds
  /** A ticket was ready, a terminal free and the money there to start it, but the hands were elsewhere. */
  hands: number
  /** Money stopped the build: a job was on hold, or a free terminal with a ticket could not pay to start. */
  moneyStop: number
  /** Not stopped, but the bot kept out of Fast, which it wanted, because the money could not carry it (Coder.heldFast). */
  moneyFast: number
  /** Every terminal had a job, none of them on hold: another would have built more. */
  busy: number
  play: number // a playtest ran
  interestSec: number // interest x seconds
}

export const noLimits = (): Limits => ({
  live: 0,
  hands: 0,
  moneyStop: 0,
  moneyFast: 0,
  busy: 0,
  play: 0,
  interestSec: 0,
})

/** Seconds money was short: it stopped the build or kept the bot out of Fast (agents/bot.ts moneyHolds). */
export const moneyShort = (l: Limits): number => l.moneyStop + l.moneyFast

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
  for (const t of ts) {
    if (t.job) {
      if (t.job.held) stop = true
      continue
    }
    if (ticketFor(s, t) === null) continue
    if (!canAfford(s, startCost(s), 'tokens')) stop = true
    else if (coder.typing?.term !== t.id) hands = true
  }
  if (hands) l.hands += dt
  if (stop) l.moneyStop += dt
  else if (coder.heldFast) l.moneyFast += dt
  if (ts.length > 0 && !stop && ts.every((t) => t.job !== null)) l.busy += dt
}

/** Shares of the live seconds, in whole percent: hands / money stopped / every terminal busy / playtest. */
export const limitShares = (l: Limits): string =>
  [l.hands, l.moneyStop, l.busy, l.play].map((v) => String(Math.round((100 * v) / Math.max(1, l.live))).padStart(2)).join('/')
