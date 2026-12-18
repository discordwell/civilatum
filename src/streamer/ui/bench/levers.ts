// The levers of pace (play-w3f: a careful new player stayed on one terminal in Regular and nothing said Fast or a
// second terminal were the levers). Each control on the bench says in one line what it does to speed and to money,
// with the simulation's own numbers; and when the pace runs past the season, the bench names the cheapest lever the
// player can afford that brings it inside. Pure: the bench draws these and the tests check them.
import { IDLE_GACHA_TEXT, LEVER_TEXT } from '../../content/screens'
import {
  AGENTS,
  STRAPS,
  UNLOCKS,
  gauges,
  harnessOf,
  peakAgents,
  presetHarness,
  unlockStatus,
} from '../../sim/systems/agents'
import type { CardKind, Harness } from '../../sim/systems/agents/types'
import { TOTAL_POINTS } from '../../sim/systems/build'
import { onAir } from '../../sim/systems/desk'
import { autoSpinNeeds } from '../../sim/systems/gacha'
import { UPGRADES, cannotBuy, owns, tokenPrice, workerCap } from '../../sim/systems/upgrades'
import type { Action, GameState } from '../../sim/types'
import { fmtInt, fmtMoney } from '../format'
import { dayAt, forecast, wordOf, workBetween } from './pace'
import type { PaceWord } from './pace'

const fill = (t: string, v: Record<string, string | number>): string =>
  t.replace(/\{(\w+)\}/g, (a, k: string) => String(v[k] ?? a))

/** 2 -> '2', 2.5 -> '2.5', 2.16 -> '2.2'; `places` 2 keeps 1.25. */
const times = (x: number, places = 1): string => `${+x.toFixed(places)}`
const pct = (x: number): number => Math.round(100 * x)

// ---------- one line at each control ----------

/** Under Fast | Regular: what fast mode does to speed and to money. */
export const speedLine = (): string =>
  fill(LEVER_TEXT.fast, { speed: times(AGENTS.fastSpeed), cost: times(AGENTS.fastCost) })

/** Under Type | Mash: what the typing mode does to speed and to money. */
export const typingLine = (): string => fill(LEVER_TEXT.typing, { chars: AGENTS.mashChars })

/** Under the terminal count: what more terminals do, and where the worker cap stops them. */
export function termsLine(s: GameState): string {
  const n = s.agents.terminals.length
  const cap = workerCap(s)
  const peak = peakAgents(harnessOf(s, s.agents.terminals[0]?.chip ?? 1))
  const fed = Math.floor(cap / Math.min(peak, cap))
  if (n > fed) return fill(LEVER_TEXT.termsCapped, { n, cap, fed })
  return n === 1 ? LEVER_TEXT.termsOne : fill(LEVER_TEXT.terms, { n })
}

/** Under the worker cap: agents at once across every terminal. */
export const capLine = (s: GameState): string => fill(LEVER_TEXT.cap, { cap: workerCap(s) })

/** Under a card on the strap: its seconds and its money a second at this speed, and what it does to the others. */
export function cardLine(card: CardKind, s: GameState): string {
  const fast = s.agents.fast
  const speed = fast ? AGENTS.fastSpeed : 1
  const dollars = (kind: keyof typeof AGENTS.rate): string =>
    fmtMoney(AGENTS.rate[kind] * AGENTS.workerSec * (fast ? AGENTS.fastCost : 1) * tokenPrice(s))
  const sec = (kind: keyof typeof AGENTS.stageSec): string => `${+(AGENTS.stageSec[kind] / speed).toFixed(1)}`
  const T = LEVER_TEXT.cards
  switch (card) {
    case 'builder':
      return fill(T.builder, { sec: sec('build'), points: times(AGENTS.pointsPerSec * speed), money: dollars('build') })
    case 'planner':
      return fill(T.planner, { sec: sec('plan'), money: dollars('plan'), more: pct(AGENTS.planPoints - 1) })
    case 'tester':
      return fill(T.tester, { sec: sec('test'), money: dollars('test'), found: pct(1 - AGENTS.testMiss) })
    case 'judge':
      return fill(T.judge, { sec: sec('judge'), money: dollars('judge'), caught: pct(1 - AGENTS.judgeMiss) })
    case 'swarm': {
      const n = AGENTS.swarmN
      return fill(T.swarm, { n, points: times(n ** AGENTS.swarmExp), money: times(n * AGENTS.overhead) })
    }
    case 'conductor':
      return fill(T.conductor, { money: times(AGENTS.conductorCost) })
  }
}

// ---------- the desk's speed, and the levers that change it ----------

/** What sets the desk's speed: the terminals, fast mode, the worker cap and the price, and the harness they run. */
export interface Setup {
  terms: number
  fast: boolean
  cap: number
  price: number
  h: Harness
  conductor: boolean
}

/** The desk as it stands: the first terminal's harness stands for what the terminals run. */
export function setupOf(s: GameState): Setup {
  const a = s.agents
  const h = harnessOf(s, a.terminals[0]?.chip ?? 1)
  const conductor = h.head && a.cards.includes('conductor') && STRAPS[a.strap].head
  return { terms: a.terminals.length, fast: a.fast, cap: workerCap(s), price: tokenPrice(s), h, conductor }
}

const measured = new Map<string, { perSec: number; costPerPoint: number }>()

/** One terminal's measured job: agents' points a second and dollars a point (the gauges' seeded jobs, kept). */
function measure(x: Setup): { perSec: number; costPerPoint: number } {
  const key = `${x.h.head}|${x.h.slots.join()}|${x.fast}|${x.cap}|${x.price}|${x.conductor}`
  let m = measured.get(key)
  if (!m) {
    const g = gauges(x.h, { fast: x.fast, cap: x.cap, price: x.price, conductor: x.conductor, jobs: 200 })
    m = { perSec: g.perSec, costPerPoint: g.costPerPoint }
    if (measured.size > 200) measured.clear()
    measured.set(key, m)
  }
  return m
}

/** Agents' points a second of the whole desk: one terminal's jobs, times the terminals the worker cap can feed. */
export function deskRate(x: Setup): number {
  const peak = Math.min(peakAgents(x.h), x.cap)
  return measure(x).perSec * Math.min(x.terms, x.cap / peak)
}

export type LeverId = 'terminal' | 'fast' | 'swarm' | 'cap'

export interface Lever {
  id: LeverId
  says: string // what to do: "Open a second terminal"
  why: string // what it costs: "the same price a point"
  day: number | null // the forecast with it
  word: PaceWord
  price: number // paid now
  finish: number // what the rest of the build costs with it: its price, and every point left at its price a point
  daily: number // a day of its tokens at the forecast's pace
  act: Action[] // what its button does; empty when it is bought in the shop
  shop: string | null // the shop row it is bought at: a selector inside the shop section
}

const ORDINAL = ['first', 'second', 'third', 'fourth']

/**
 * Every lever the desk has left, each with the forecast it would make, measured from `from` (the desk as the bench
 * opened, whose pace yesterday was): another terminal, fast mode, the Swarm card run as SWARM IT, the next rung of
 * the worker cap. Null when there is no forecast.
 */
export function levers(s: GameState, from: Setup): Lever[] | null {
  const f = forecast(s)
  if (!f || f.built) return null
  const now = setupOf(s)
  const base = deskRate(from)
  const left = workBetween(s.build.points, TOTAL_POINTS)
  const m = s.money.yesterday
  const bill = m ? m.spent.tokens + m.creditUsed : 0
  const cpp = measure(now).costPerPoint
  const out: Lever[] = []
  /** A lever as `x`, the desk with it pulled: kept only when it makes this desk faster. */
  const add = (id: LeverId, x: Setup, says: string, why: string, price = 0, act: Action[] = [], shop?: string) => {
    const ratio = deskRate(x) / Math.max(base, 1e-9)
    if (ratio <= deskRate(now) / Math.max(base, 1e-9) + 1e-3) return
    const day = dayAt(s, f.perDay * ratio)
    const xc = measure(x).costPerPoint
    const daily = bill * ratio * (xc / cpp)
    const finish = price + left * xc
    out.push({ id, says, why, day, word: wordOf(day), price, finish, daily, act, shop: shop ?? null })
  }
  const L = LEVER_TEXT.levers
  const a = s.agents
  if (now.terms < AGENTS.maxTerminals) {
    const says = fill(L.terminal, { nth: ORDINAL[now.terms] ?? 'another' })
    add('terminal', { ...now, terms: now.terms + 1 }, says, L.terminalWhy, 0, [{ type: 'agents/open' }])
  }
  if (!now.fast) {
    const why = fill(L.fastWhy, { point: times(AGENTS.fastCost / AGENTS.fastSpeed, 2) })
    add('fast', { ...now, fast: true }, L.fast, why, 0, [{ type: 'agents/fast', on: true }])
  }
  if (unlockStatus(s, 'swarm') === 'open') {
    const { price } = UNLOCKS.find((u) => u.id === 'swarm')!
    const h = presetHarness('SWARM IT', [...a.cards, 'swarm'], a.strap)
    const why = fill(L.shopWhy, { price: fmtMoney(price) })
    add('swarm', { ...now, h, conductor: false }, L.swarm, why, price, [], '[data-unlock="swarm"]')
  }
  const rung = (['workers8', 'workers16', 'workers32'] as const).find((id) => cannotBuy(s, id) !== 'owned')
  if (rung && cannotBuy(s, rung) !== 'locked') {
    const { price, workers } = UPGRADES[rung]
    const why = fill(L.shopWhy, { price: fmtMoney(price) })
    add('cap', { ...now, cap: workers! }, fill(L.cap, { cap: workers! }), why, price, [], `[data-rung="${rung}"]`)
  }
  return out
}

/** What the bench says under the pace: today's changes, and the lever to pull. */
export interface Advice {
  /** The forecast with the changes made on this bench, when they changed it. */
  today: { day: number | null; word: PaceWord } | null
  /** The cheapest lever the player can afford that brings the forecast inside the season. */
  lever: Lever | null
  /** No lever on its own brings it inside: the affordable one that comes closest. */
  closest: Lever | null
}

/**
 * The advice under a forecast past the season. Affordable: its price within the balance, and a day of its tokens
 * within what is left and a day's income. Cheapest: what finishing the build costs with it, price included, so a
 * lever that buys speed at the same price a point (another terminal) comes before one that charges more a point.
 */
export function advice(s: GameState, from: Setup): Advice | null {
  const f = forecast(s)
  const list = levers(s, from)
  if (!f || !list) return null
  const ratio = deskRate(setupOf(s)) / Math.max(deskRate(from), 1e-9)
  const changed = Math.abs(ratio - 1) > 1e-3
  const todayDay = changed ? dayAt(s, f.perDay * ratio) : null
  const today = changed ? { day: todayDay, word: wordOf(todayDay) } : null
  if ((today?.word ?? f.word) !== 'past') return { today, lever: null, closest: null }
  const m = s.money.yesterday
  const income = m ? Object.values(m.income).reduce((x, y) => x + y, 0) - m.spent.gacha : 0
  const have = s.money.balance + s.money.credit
  const affordable = list.filter((l) => l.price <= have && l.daily <= have - l.price + income)
  const inside = affordable.filter((l) => l.word !== 'past').sort((x, y) => x.finish - y.finish)
  const nearest = [...affordable].sort((x, y) => (x.day ?? Infinity) - (y.day ?? Infinity))[0] ?? null
  return { today, lever: inside[0] ?? null, closest: inside[0] ? null : nearest }
}

/** A lever's line: what to do and the day it makes. */
export const leverLine = (l: Lever): string =>
  fill(l.day === null ? LEVER_TEXT.leverNever : LEVER_TEXT.lever, { says: l.says, day: l.day ?? '', why: l.why })

/** "With today's changes: about day 16." */
export const todayLine = (t: { day: number | null }): string =>
  t.day === null ? LEVER_TEXT.todayNever : fill(LEVER_TEXT.today, { day: fmtInt(t.day) })

// ---------- a layout the money cannot run ----------

/**
 * The layout the bench goes live with puts Gacha Gamblor on stream and the money cannot run it: no ball by hand, or
 * Auto-Spin (owned and on) stops under what there is. Why, with the sums, and that Overlock is free; null when the
 * machine can run (play-w3f: a broke player's Gacha layout went live idle and only the board's small print said why).
 */
export function idleGachaLines(s: GameState): string[] | null {
  if (!(onAir(s.desk).share.gacha > 0)) return null
  const have = s.money.balance
  const g = s.gacha
  const T = IDLE_GACHA_TEXT
  if (have < g.bet) return [fill(T.ball, { bet: fmtMoney(g.bet), have: fmtMoney(have) }), T.overlock]
  const need = autoSpinNeeds(s)
  if (g.auto && owns(s, 'autoSpin') && have < need)
    return [fill(T.auto, { need: fmtMoney(need), have: fmtMoney(have) }), T.overlock]
  return null
}
