// What the lever tests share: a lever taken as its button and shop rows take it, and the next bench's forecast after a
// day played from a bench, with the lever or without, by a player who buys nothing else that day.
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import type { BotProfile } from '../../sim/bot'
import { dispatch } from '../../sim/core'
import { benchCode } from '../../sim/systems/agents/bot'
import { earnedOf } from '../../sim/systems/money'
import type { Action, GameState } from '../../sim/types'
import type { Lever } from './levers'
import { forecast } from './pace'

/**
 * What the lever's button and its shop rows do: the button's own actions, each part bought where it is sold, and then
 * what puts it to work (the recipe, the Conductor on the head ring), as the bench names it once nothing is left to buy.
 */
export function take(s: GameState, l: Lever): void {
  const bought: Action[] = l.buy.map((id) => ({ type: 'agents/buy', id }))
  for (const a of [...l.act, ...bought, ...(l.buy.length > 0 ? l.work : [])]) dispatch(s, a)
}

/** The careful player on the day the bench advised: it follows the advice and buys nothing else. */
export const FOLLOWS: BotProfile = { ...PROFILES.careful, shop: undefined }

export const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length

/**
 * The next bench's forecast after `s` plays its day as `player` (the careful one who buys nothing), the lever taken or
 * not, and the seconds a job waited for money.
 */
export function nextDay(
  s0: GameState,
  seed: number,
  lever: Lever | null,
  player: BotProfile = FOLLOWS,
): { day: number; held: number } | null {
  const s = structuredClone(s0)
  if (lever) take(s, lever)
  let held = 0
  playDay(s, makeBot(player, seed), (x) => {
    if (x.agents.terminals.some((term) => term.job?.wait === 'money')) held += 0.1
  })
  if (s.clock.phase !== 'summary') return null
  dispatch(s, { type: 'clock/nextDay' })
  const day = forecast(s)?.day
  return day ? { day, held } : null
}

/** What `days` stream days made from a bench: the build points, and what chat paid (the stream's income). */
export interface Made {
  points: number
  income: number
  next: number | null // the forecast on the first bench after the bench, its day played
}

/**
 * The next `days` stream days from a copy of `bench` with `l` taken (or nothing), played by `profile` as a player who
 * buys nothing more: its terminals as the lever left them, its harnesses refilled from their recipes each morning, as
 * scripts/balance/levers.ts arm() plays a lever (build-person-w3m item 4). A person's own bench refills COOK IT's recipe
 * every morning, so a card bought is put to work the way the bench's recipe puts it; and a Conductor on harness 1's
 * head ring is put back on after the refill (COOK IT's recipe leaves the ring empty), as a player who put it there
 * keeps it (fix-bench-w3o-r2: the refill took it off each morning, and the Conductor's arm played as no lever at all).
 */
export function daysAfter(bench: GameState, profile: BotProfile, seed: number, l: Lever | null, days: number): Made {
  const s = structuredClone(bench)
  if (l) take(s, l)
  const n = s.agents.terminals.length
  const conduct = profile.code?.conduct || s.agents.harnesses[0]!.head
  const style = profile.code ? { ...profile.code, terminals: n, conduct } : undefined
  const kept: BotProfile = {
    ...profile,
    shop: undefined,
    ...(style ? { code: { ...style, setup: false } } : {}),
    ...(profile.person ? { person: { ...profile.person, terminals: [[1, n]] } } : {}),
  }
  const bot = makeBot(kept, seed)
  const from = s.build.points
  let income = 0
  let next: number | null = null
  for (let d = 0; d < days && s.clock.phase !== 'won'; d++) {
    if (s.clock.phase === 'summary') {
      dispatch(s, { type: 'clock/nextDay' })
      if (d === 1) next = forecast(s)?.day ?? null
    }
    if (style) for (const a of benchCode(s, style)) dispatch(s, a)
    playDay(s, bot)
    income += earnedOf(s.money.today)
  }
  return { points: s.build.points - from, income, next }
}
