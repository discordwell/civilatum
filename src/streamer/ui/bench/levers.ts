// The levers of pace (play-w3f: a careful new player stayed on one terminal in Regular and nothing said Fast or a
// second terminal were the levers). Each control on the bench says in one line what it does to speed and to money,
// with the simulation's own numbers; and when the pace reads Late, the bench names the cheapest lever the player can
// afford that brings the publish day sooner, or, when none is affordable, the cheapest that would and what it lacks.
// Pure: the bench draws these and the tests check them.
import { IDLE_GACHA_TEXT, LEVER_TEXT } from '../../content/screens'
import {
  AGENTS,
  STRAPS,
  UNLOCKS,
  coordinated,
  gauges,
  harnessOf,
  peakAgents,
  presetHarness,
  unlockStatus,
} from '../../sim/systems/agents'
import type { CardKind, Harness } from '../../sim/systems/agents/types'
import { TOTAL_POINTS } from '../../sim/systems/build'
import { CLOCK } from '../../sim/systems/clock'
import { onAir } from '../../sim/systems/desk'
import { autoSpinNeeds } from '../../sim/systems/gacha'
import { earnedOf } from '../../sim/systems/money'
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

/**
 * Jobs that run at once on `terms` terminals under the worker cap, as the levers count them: each terminal runs one,
 * and the cap fits `cap / peak` of a harness whose busiest stage needs `peak` agents (its smaller stages fill the gaps,
 * so the fraction counts). The terminals line and the levers both read it, so they never disagree.
 */
export const jobsAtOnce = (terms: number, cap: number, peak: number): number =>
  Math.min(terms, cap / Math.min(peak, cap))

/**
 * Under the terminal count: what more terminals do, and where the worker cap stops them, in the levers' own figures.
 * verify-teach-w3g-r1: on a cap of 4 with a 3-agent COOK IT, one terminal promised that a second made "twice the
 * points", and the same line said "runs 1 of these jobs at a time" the moment the second was open.
 */
export function termsLine(s: GameState): string {
  const n = s.agents.terminals.length
  const cap = workerCap(s)
  const peak = Math.min(peakAgents(harnessOf(s, s.agents.terminals[0]?.chip ?? 1)), cap)
  const fed = Math.floor(cap / peak)
  const now = jobsAtOnce(n, cap, peak)
  if (n === 1) {
    const more = jobsAtOnce(2, cap, peak) / now
    if (more >= 1.95) return LEVER_TEXT.termsOne
    return fill(LEVER_TEXT.termsOneCapped, { cap, peak, more: pct(more - 1) })
  }
  if (n > fed) return fill(LEVER_TEXT.termsCapped, { n, cap, fed, x: times(now) })
  return fill(LEVER_TEXT.terms, { n })
}

/** Under the worker cap: agents at once across every terminal. */
export const capLine = (s: GameState): string => fill(LEVER_TEXT.cap, { cap: workerCap(s) })

/**
 * Under a card on strap `h`: its seconds and its money a second at this speed, and what it does to the others. The
 * money is what its stage bills in a job of `h`, the 10% to coordinate included when `h` has more than one stage or a
 * swarm (verify-teach-w3g-r1: a Planner said $9/s where COOK IT with the Swarm billed $9.90/s). A Swarm's money is a
 * multiple of the next card's line on the same strap, which already counts that 10%.
 */
export function cardLine(card: CardKind, s: GameState, h: Harness): string {
  const fast = s.agents.fast
  const speed = fast ? AGENTS.fastSpeed : 1
  const each = AGENTS.workerSec * (fast ? AGENTS.fastCost : 1) * tokenPrice(s) * (coordinated(h) ? AGENTS.overhead : 1)
  const dollars = (kind: keyof typeof AGENTS.rate): string => fmtMoney(AGENTS.rate[kind] * each)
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
      return fill(T.swarm, { n, points: times(n ** AGENTS.swarmExp), money: n })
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

interface Measured {
  perSec: number // agents' points a second of a job
  costPerPoint: number
  sec: number // a job's seconds
}

const measured = new Map<string, Measured>()

/** One terminal's measured job: its points a second, dollars a point and seconds (the gauges' seeded jobs, kept). */
function measure(x: Setup): Measured {
  const key = `${x.h.head}|${x.h.slots.join()}|${x.fast}|${x.cap}|${x.price}|${x.conductor}`
  let m = measured.get(key)
  if (!m) {
    const g = gauges(x.h, { fast: x.fast, cap: x.cap, price: x.price, conductor: x.conductor, jobs: 200 })
    m = { perSec: g.perSec, costPerPoint: g.costPerPoint, sec: g.sec }
    if (measured.size > 200) measured.clear()
    measured.set(key, m)
  }
  return m
}

/**
 * Agents' points a second of the whole desk at full tilt: one terminal's jobs, times the jobs the worker cap runs at
 * once. What the money must carry (Lever.carry); the pace the hands keep is deskPace.
 */
export function deskRate(x: Setup): number {
  return measure(x).perSec * jobsAtOnce(x.terms, x.cap, peakAgents(x.h))
}

/** A prompt's seconds before there is a yesterday: the gauges' 30 characters at 3.5 a second (agents/measure.ts). */
const PROMPT_SEC = 30 / 3.5

/** The seconds the hands took a prompt yesterday: typing against prompts sent (agents' day). */
export function handsOf(s: GameState): number {
  const y = s.agents.yesterday
  return y && y.prompts > 0 ? y.typingSec / y.prompts : PROMPT_SEC
}

/**
 * What a terminal past the first loses to the hands for each prompt they type: a share HANDS x k x hands / a job's
 * seconds of the day for the k-th (deskPace). Fitted (fix-screens-w3i-r3, bench.mts, seeds 1501-1540, benches of days
 * 2-6, the second terminal taken and not on the same dice): careful and average players who buy nothing typed 9 s a
 * prompt against jobs of 49 s, and a second terminal built 1.71x and 1.43x the day without it (their typing ceilings
 * differ, which one terminal never reaches; nothing on one terminal tells them apart), 1.56x for the two; the brute
 * player, 9 s against jobs of 89 s, 1.79x. At HANDS 1 (the prompts alone) the share gives 1.63x and 1.80x, and the
 * next bench read 1.6 days later than the day said on the two's pool; at 1.25, 1.55x and 1.75x, and 1.0 days (careful
 * 0.0, average 2.0; 4.2 at a93e080, which counted twice the desk).
 */
const HANDS = 1.25

/**
 * Agents' points a second of the desk as one pair of hands feeds it, `hands` seconds a prompt. The first terminal's
 * jobs run as the run's pace already counts them; the k-th more runs a share 1 - HANDS x k x hands / a job's seconds
 * of the day, since the hands that type its prompt are typing the others' (none with a Conductor, which prompts
 * itself). verify-screens-w3i-r3: counted as twice the desk, a second terminal's "about day N" landed 3 to 5 days late.
 */
export function deskPace(x: Setup, hands: number): number {
  const m = measure(x)
  const rho = x.conductor ? 0 : hands / Math.max(m.sec, 1e-9)
  const jobs = jobsAtOnce(x.terms, x.cap, peakAgents(x.h))
  let fed = 0
  for (let k = 1; k - 1 < jobs; k++) {
    const share = k === 1 ? 1 : Math.max(0, 1 - HANDS * k * rho)
    fed += Math.min(1, jobs - (k - 1)) * share
  }
  return m.perSec * fed
}

export type LeverId = 'terminal' | 'fast' | 'swarm' | 'cap'

/** One lever on its own: what it changes on the desk, what to do, its price, its button or its shop row. */
interface Move {
  id: LeverId
  apply(x: Setup): Setup
  says: string // what to do, as a clause: "open a second terminal"
  price: number // paid now
  act: Action[] // what its button does; empty when it is bought in the shop
  shop: string | null // the shop row it is bought at: a selector inside the shop section
}

/** A lever to pull: one move, or several pulled together, with the forecast they make. */
export interface Lever {
  ids: LeverId[]
  id: string // the ids joined by '+': 'terminal', 'terminal+fast'
  says: string // what to do: "Open a second terminal and turn on Fast"
  why: string // what it costs: "a point costs 1.25×", "$10,000 in the shop"
  day: number | null // the forecast with it
  word: PaceWord | null
  price: number // paid now
  finish: number // what the rest of the build costs with it: its price, and every point left at its price a point
  // A day of its tokens: the run's pace on the desk as it stands, sped up by what the lever does to each job, at its
  // price a point. Not by the jobs another terminal adds: one pair of hands types their prompts (needOf).
  daily: number
  // A stream day of the lever's desk at full tilt in Regular, every terminal running: what the money in hand and a
  // day's income carry before the lever is called affordable (needOf).
  carry: number
  act: Action[] // what its button does; empty when all of it is bought in the shop
  shop: string | null // the shop row its first bought part is at
}

const ORDINAL = ['first', 'second', 'third', 'fourth']

/** The levers the desk has left: another terminal, fast mode, the Swarm card run as SWARM IT, the next cap rung. */
function moves(s: GameState, now: Setup): Move[] {
  const L = LEVER_TEXT.levers
  const a = s.agents
  const out: Move[] = []
  if (now.terms < AGENTS.maxTerminals) {
    const says = fill(L.terminal, { nth: ORDINAL[now.terms] ?? 'another' })
    const apply = (x: Setup): Setup => ({ ...x, terms: x.terms + 1 })
    out.push({ id: 'terminal', apply, says, price: 0, act: [{ type: 'agents/open' }], shop: null })
  }
  if (!now.fast) {
    const apply = (x: Setup): Setup => ({ ...x, fast: true })
    out.push({ id: 'fast', apply, says: L.fast, price: 0, act: [{ type: 'agents/fast', on: true }], shop: null })
  }
  if (unlockStatus(s, 'swarm') === 'open') {
    const { price } = UNLOCKS.find((u) => u.id === 'swarm')!
    const h = presetHarness('SWARM IT', [...a.cards, 'swarm'], a.strap)
    const apply = (x: Setup): Setup => ({ ...x, h, conductor: false })
    out.push({ id: 'swarm', apply, says: L.swarm, price, act: [], shop: '[data-unlock="swarm"]' })
  }
  const rung = (['workers8', 'workers16', 'workers32'] as const).find((id) => cannotBuy(s, id) !== 'owned')
  if (rung && cannotBuy(s, rung) !== 'locked') {
    const { price, workers } = UPGRADES[rung]
    const apply = (x: Setup): Setup => ({ ...x, cap: workers! })
    out.push({ id: 'cap', apply, says: fill(L.cap, { cap: workers! }), price, act: [], shop: `[data-rung="${rung}"]` })
  }
  return out
}

/** "a", "a and b", "a, b and c", with its first letter raised. */
function clauses(parts: string[]): string {
  const said = parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
  return said.charAt(0).toUpperCase() + said.slice(1)
}

/**
 * Every lever the desk has left, and every set of them pulled together, each with the forecast it would make,
 * measured from `from` (the desk as the bench opened, whose pace yesterday was). verify-teach-w3g-r1: weighed one at a
 * time, a careful player whose every single lever left it near day 20 was sent to a $10,000 Swarm that did as little,
 * while a second terminal and Fast together, both free, reached day 11 to 14. A set is kept only when it makes this
 * desk faster, and only when each of its levers adds speed on top of the rest. Null when there is no forecast.
 */
export function levers(s: GameState, from: Setup): Lever[] | null {
  const f = forecast(s)
  if (!f || f.built) return null
  const now = setupOf(s)
  const hands = handsOf(s)
  const rateOf = (x: Setup): number => deskPace(x, hands)
  const base = Math.max(rateOf(from), 1e-9)
  const left = workBetween(s.build.points, TOTAL_POINTS)
  const pace = f.perDay * (rateOf(now) / base) // agents' points a day at the run's pace, on the desk as it stands
  const cpp = measure(now).costPerPoint
  const all = moves(s, now)
  const pulled = (set: Move[]): Setup => set.reduce((x, mv) => mv.apply(x), now)
  const L = LEVER_TEXT.levers
  const out: Lever[] = []
  for (let bits = 1; bits < 1 << all.length; bits++) {
    const set = all.filter((_, i) => bits & (1 << i))
    const x = pulled(set)
    // Another terminal counts only when the worker cap runs its job whole beside the others. Measured
    // (fix-screens-w3i-r1, why5.ts): on a cap of 4 with a 3-agent stage, the third more its fraction counts was not
    // there; the second terminal's job waited for agents 105-242 s of the day and the day built -20% to +35% (about
    // +2% on the mean), and the next forecast came no sooner on 3 of 4 such benches.
    if (set.some((mv) => mv.id === 'terminal') && Math.floor(x.cap / Math.min(peakAgents(x.h), x.cap)) < x.terms) continue
    const rate = rateOf(x)
    if (rate <= rateOf(now) * (1 + 1e-3)) continue
    const idle = (mv: Move): boolean => rateOf(pulled(set.filter((o) => o !== mv))) >= rate * (1 - 1e-3)
    if (set.length > 1 && set.some(idle)) continue
    const ratio = rate / base
    const day = dayAt(s, f.perDay * ratio)
    const xc = measure(x).costPerPoint
    const regular = { ...x, fast: false }
    const price = set.reduce((a, mv) => a + mv.price, 0)
    const point = xc / cpp
    // What it does to each job (Fast, a bigger swarm, a cap that feeds it), without the jobs another terminal adds.
    const each = rateOf({ ...x, terms: now.terms }) / rateOf(now)
    const why = [
      Math.abs(point - 1) < 0.02 ? L.samePoint : fill(L.point, { point: times(point, 2) }),
      ...(price > 0 ? [fill(L.shop, { price: fmtMoney(price) })] : []),
    ].join(', ')
    out.push({
      ids: set.map((mv) => mv.id),
      id: set.map((mv) => mv.id).join('+'),
      says: clauses(set.map((mv) => mv.says)),
      why,
      day,
      word: wordOf(day),
      price,
      finish: price + left * xc,
      daily: pace * each * xc,
      carry: deskRate(regular) * measure(regular).costPerPoint * CLOCK.liveSec,
      act: set.flatMap((mv) => mv.act),
      shop: set.find((mv) => mv.shop)?.shop ?? null,
    })
  }
  return out
}

/** A lever the player cannot pay for yet: what it needs in hand, what there is, and what the last stream earned. */
export interface Wanting {
  lever: Lever
  need: number
  have: number
  earned: number
  /** With Fast on, what a point costs in Regular against Fast: the same money builds more. Null in Regular. */
  regular: number | null
}

/** What the bench says under the pace: today's changes, and the lever to pull. */
export interface Advice {
  /** The forecast with the changes made on this bench, when they changed it. */
  today: { day: number | null; word: PaceWord | null } | null
  /** Late: the cheapest lever, or set of levers, the player can afford that brings the publish day sooner. */
  lever: Lever | null
  /** Late, and nothing the player can afford brings it sooner: the lever that needs the least, and what it lacks. */
  wanting: Wanting | null
  /** Late, and no lever left on the desk brings it sooner at all: the bench says so, and what still does. */
  maxed: boolean
}

/** The share of a day's tokens a lever needs in hand at the open (needOf): with a price, and free. */
const START = { priced: 1 / 2, free: 1 / 8 }

/**
 * The money a lever needs in hand to run, by the bench's rule: a day of its tokens within the money and a day's income,
 * its price on top, and in hand at the open enough of the day's tokens to carry its start, when the jobs bill before
 * the income has come in. A day of its tokens is the run's pace, sped up by what the lever does to each job, at its
 * price a point (Lever.daily): the money has to pay for the points the desk makes now before a lever can add any.
 * Measured (fix-screens-w3i-r1, measure.ts): a day at the run's pace on the bench's desk costs about what the day then
 * bills (1.06x, the median of 422 bot days), while a second terminal took 0.2x to 1.1x more money, not the 2x its speed
 * would bill, since one pair of hands types for both. Where the money cannot pay the run's own pace (a stream that died
 * with $196 left), no lever can add speed, and none is called affordable.
 *
 * The start of the day: a lever with a price is paid from the money in hand at the open, and keeps half a day of its
 * tokens beside it (verify-teach-w3g-r1 sent a careful player with $17,705 to a $15,000 worker cap, and the next day's
 * jobs starved at $1). A free lever leaves the money in hand as it is, and keeps an eighth (START). verify-screens-w3i-r2:
 * at half a day, the bench told careful players who buy nothing, on 8 of 15 day 1 nights, that a free second terminal
 * was $5,451 short (seed 1302: $10,532 in hand for a day billed $21,064, with $5,081 and a stream that made $18,212),
 * while opened anyway it came sooner on 15 of 16 such benches and waited 0 s for money on 14. Measured
 * (fix-screens-w3i-r2, bill.ts, Late benches of careful and average players who buy nothing, seeds 1301-1330): what
 * the start of a day takes in hand beyond the day's tokens less its income is 0.2% of the day's tokens on the median,
 * 12.5% at the 90th percentile and 28% at most (582 days that never waited for money), of a day that bills about 0.8x
 * Lever.daily; at an eighth, a second terminal is called affordable on 279 of 300 benches, and taken it came sooner on
 * 272 and never waited for money on 271.
 *
 * The end of the day: the money in hand and a day's income carry the lever's desk all day at full tilt in Regular, its
 * cheapest mode, every terminal running (Lever.carry). Where they cannot, money is the limit (user, 2026-12-14: "money
 * is your primary limit"), and a lever that spends it faster builds less. land-screens-w3i held a93e080 on it: a
 * careful player with $13,684 and Fast on (seed 9, day 5, a stream that made $32,955) was told a second terminal was
 * affordable; opened, its jobs waited 135 s for money (jobs.ts resumes held jobs at AGENTS.resumeSec of every job's
 * burn), the day built 412 points against 666 without it, and the publish day came 2 days later. Measured
 * (fix-screens-w3i-r3, bench.mts and model.py, seeds 1501-1540 and 1-20, benches of days 2-6, taken and not on the same
 * dice): no rule on the money in hand, the income, the burn against the income or yesterday's waits told such benches
 * apart; this one does. A careful player who shops (seeds 1501-1540, days 3-6) was named a lever on 74 benches, 11 of
 * which came later or no sooner; with it, 42, every one sooner (seeds 1-20, days 3-5: 22 with 2 later, then 18 with
 * none). It names fewer: of that player's 59 benches where a second terminal came sooner and never waited for money,
 * 42 against 56. A new player keeps his: on day 2 of careful players who buy nothing, 23 of 27 such benches (25
 * before), and 16 of 17 on seeds 1301-1330, as before.
 */
export const needOf = (l: Lever, income: number): number =>
  l.price + Math.max(l.daily * (l.price > 0 ? START.priced : START.free), l.daily - income, l.carry - income)

/**
 * The advice under a Late forecast (user, 2026-12-19: "let's not have a time limit or fail state"; Late has no end, so
 * the advice is how to publish sooner, not how to beat a line). Of the levers that bring the publish day sooner, the
 * cheapest the player can afford: what finishing the build costs with it, price included, so a lever that buys speed
 * at the same price a point (another terminal) comes before one that charges more a point, and of two at the same cost
 * the sooner. When none is affordable, the one that needs the least money in hand, with what it lacks: money binds, so
 * on day 2 most new players can afford none (land-day1-w3h: 9 of 10 careful and average ones), and an empty bench told
 * them nothing. Early and On time get no advice: the run is where the score wants it.
 */
export function advice(s: GameState, from: Setup): Advice | null {
  const f = forecast(s)
  const list = levers(s, from)
  if (!f || !list) return null
  const ratio = deskPace(setupOf(s), handsOf(s)) / Math.max(deskPace(from, handsOf(s)), 1e-9)
  const changed = Math.abs(ratio - 1) > 1e-3
  const todayDay = changed ? dayAt(s, f.perDay * ratio) : null
  const today = changed ? { day: todayDay, word: wordOf(todayDay) } : null
  const at = today ?? f
  if (at.word !== 'late' || at.day === null) return { today, lever: null, wanting: null, maxed: false }
  const m = s.money.yesterday
  const income = m ? Object.values(m.income).reduce((x, y) => x + y, 0) - m.spent.gacha : 0
  const have = s.money.balance + s.money.credit
  const sooner = list.filter((l) => l.day !== null && l.day < at.day!)
  const cheapest = (x: Lever, y: Lever): number => x.finish - y.finish || x.day! - y.day!
  const lever = sooner.filter((l) => needOf(l, income) <= have).sort(cheapest)[0] ?? null
  if (lever) return { today, lever, wanting: null, maxed: false }
  const least = [...sooner].sort((x, y) => needOf(x, income) - needOf(y, income) || x.day! - y.day!)[0]
  const earned = m ? earnedOf(m) : 0
  // fix-screens-w3i-r1: a careful run (seed 1211, day 7) with Fast on, a Swarm harness and 8 agents had no lever left
  // that brings the day sooner, and a Late bench said nothing.
  if (!least) return { today, lever: null, wanting: null, maxed: true }
  // Money is the limit: what earns it, and with Fast on the cheaper point (the brief of fix-screens-w3i-r3: "Where money
  // held the build back, give the other kind of advice: income ... or a cheaper point").
  const now = setupOf(s)
  const regular = now.fast ? measure({ ...now, fast: false }).costPerPoint / measure(now).costPerPoint : null
  const wanting = { lever: least, need: needOf(least, income), have, earned, regular }
  return { today, lever: null, wanting, maxed: false }
}

/**
 * "It needs $17,400 in hand so the money lasts the day: $2,600 short. Chat earns it: the last stream made $21,000."
 * With Fast on: "Fast is on: in Regular a point costs 0.8×, so the same money builds more."
 */
export function wantingLine(w: Wanting): string {
  const short = fill(LEVER_TEXT.short, {
    need: fmtMoney(w.need),
    have: fmtMoney(w.have),
    missing: fmtMoney(Math.max(1, w.need - w.have)),
    earned: fmtMoney(w.earned),
  })
  return w.regular === null ? short : `${short} ${fill(LEVER_TEXT.regular, { point: times(w.regular, 2) })}`
}

/** A lever's line: what to do and the day it makes (a lever the bench names always has one). */
export const leverLine = (l: Lever): string => fill(LEVER_TEXT.lever, { says: l.says, day: l.day ?? '', why: l.why })

/** "With today's changes: about day 16." */
export const todayLine = (t: { day: number | null }): string =>
  t.day === null ? LEVER_TEXT.todayNone : fill(LEVER_TEXT.today, { day: fmtInt(t.day) })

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
