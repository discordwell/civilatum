// The levers of pace (play-w3f: a careful new player stayed on one terminal in Regular and nothing said Fast or a
// second terminal were the levers). Each control on the bench says in one line what it does to speed and to money;
// and under the forecast the bench names the lever that brings the publish day sooner for one pair of hands, what it
// costs, and what it does to the stream (play3-season: the bench's first lever, a third terminal, Fast, a fourth,
// made a hand-played stream worse each time, and the scripted person measured why: the hands that type the extra
// prompts are taken off the stream). Every figure is the one model in hands.ts. Pure: the bench draws these and the
// tests check them.
import { IDLE_GACHA_TEXT, LEVER_TEXT } from '../../content/screens'
import {
  AGENTS,
  SPELL_PRESETS,
  STRAPS,
  UNLOCKS,
  coordinated,
  outOfTokens,
  presetHarness,
  runnable,
  unlockStatus,
} from '../../sim/systems/agents'
import type { UnlockId } from '../../sim/systems/agents'
import type { CardKind, Harness, StrapId } from '../../sim/systems/agents/types'
import { TOTAL_POINTS } from '../../sim/systems/build'
import { CLOCK } from '../../sim/systems/clock'
import { onAir } from '../../sim/systems/desk'
import { autoSpinNeeds } from '../../sim/systems/gacha'
import { earnedOf } from '../../sim/systems/money'
import { MODS, UPGRADES, owns, tokenPrice, workerCap } from '../../sim/systems/upgrades'
import type { UpgradeId } from '../../sim/systems/upgrades/types'
import type { Action, GameState } from '../../sim/types'
import { fmtInt, fmtMoney } from '../format'
import { keyCap } from '../KeyCap'
import { agentsRate, capped, jobsTheCapRuns, measure, paceRatio, pointsPerSec, setupOf, streamShare, typingOf } from './hands'
import type { Setup } from './hands'
import { dayAt, forecast, lastPointIn, wordOf, workBetween } from './pace'
import { GAUGE_PLACES } from './view'
import type { PaceWord } from './pace'

export { setupOf }
export type { Setup }

const fill = (t: string, v: Record<string, string | number>): string =>
  t.replace(/\{(\w+)\}/g, (a, k: string) => String(v[k] ?? a))

/** 2 -> '2', 2.5 -> '2.5', 2.16 -> '2.2'; `places` 2 keeps 1.25. */
const times = (x: number, places = 1): string => `${+x.toFixed(places)}`
const pct = (x: number): number => Math.round(100 * x)

// ---------- one line at each control ----------

/** Under Fast | Regular: what fast mode does to speed and to money. */
export const speedLine = (): string =>
  fill(LEVER_TEXT.fast, { speed: times(AGENTS.fastSpeed), cost: times(AGENTS.fastCost) })

/** Under Type | Mash: what the typing mode does. Both send the same prompt (agents/key and agents/mash). */
export const typingLine = (): string => LEVER_TEXT.typing

/**
 * Under the terminal count: what one more terminal does for one pair of hands, in the model's figures, and where the
 * worker cap stops them. play3-season: the second terminal's line said "about twice the points", and for a person who
 * types every prompt a second made 1.7x on day 2 and a third and fourth far less, each prompt typed while chat waited.
 * verify-teach-w3g-r1: on a cap of 4 with a 3-agent COOK IT, one terminal promised twice the points the cap ran.
 */
export function termsLine(s: GameState): string {
  const x = setupOf(s)
  const n = x.terms
  // fix-bench-w3o-r1: a strap emptied on the bench said "A second makes about 0× the points".
  if (!runnable(x.h)) return LEVER_TEXT.termsStopped
  if (n >= AGENTS.maxTerminals) return fill(LEVER_TEXT.termsMax, { n })
  const next = { ...x, terms: n + 1 }
  const more = paceRatio(next, x)
  const v = { n, cap: x.cap, more: times(more), add: pct(more - 1), x: times(jobsTheCapRuns(x)), nth: ORDINAL[n] ?? 'another' }
  if (capped(next) && more < 1.005) return fill(LEVER_TEXT.termsFull, v)
  if (capped(next)) return fill(n === 1 ? LEVER_TEXT.termsOneCapped : LEVER_TEXT.termsCapped, v)
  return fill(n === 1 ? LEVER_TEXT.termsOne : LEVER_TEXT.terms, v)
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

/**
 * Agents' points a second of the whole desk at full tilt: every terminal's jobs, as far as the worker cap goes (hands.ts
 * agentsRate). What the money must carry when every terminal runs all day (Lever.carry).
 */
export const deskRate = (x: Setup): number => agentsRate(x)

/**
 * The levers a person's bench names (build-bench-w3o, after the scripted person's lever table, fix-person-w3m-r2 item 4):
 * another terminal, fast mode, the Swarm, the Climbing Harness and the Chest Rig, each bought one put to work by its
 * harness's own recipe (a card in the binder builds nothing), the recipe filled from the cards already owned, and the
 * Conductor on the head ring (verify-bench-w3o-r2: once the Chest Rig was owned, as the bench itself advised, the
 * Conductor was on sale and never weighed; it made the person more points and more income on 18 of 18 benches, and the
 * bench said "No lever left brings it sooner"). And since a prompt's job is twice as long (build-money-w3t) the Planner
 * and the worker cap's rungs: one Enter now keeps a terminal busy long enough that four of them fill a cap of 4, so with
 * no rung named the bench had nothing left to burn money on by day 3 and $100,000 to $200,000 sat unspent
 * (followerMic, seeds 4201-4204). Prompt Caching, which builds no faster, is weighed by what it saves (Lever.saves). Not
 * the second harness as it comes (its SWARM IT, and the person's chip never picks it), and not the Judge and the Tester,
 * which make better work and no more points a second: no line may say that nothing is left to buy.
 */
export type LeverId = 'terminal' | 'terminals2' | 'terminals3' | 'fast' | Bought | 'ring' | 'fill'

/** A rung of the worker cap, sold beside the harness tech. */
type Rung = Extract<UpgradeId, 'workers8' | 'workers16' | 'workers32'>
const RUNGS = ['workers8', 'workers16', 'workers32'] as const
const isRung = (b: Bought): b is Rung => (RUNGS as readonly Bought[]).includes(b)

/** What a lever buys in the shop: the Swarm, the Planner, a strap, the Conductor, a rung of the worker cap, caching. */
type Bought = Extract<UnlockId, 'swarm' | 'planner' | 'climbing' | 'chestRig' | 'racing' | 'exo' | 'conductor'> | Rung | 'caching'

/** The shop's button for a part, and its row on the page. */
export const buyOf = (id: Bought): Action =>
  isRung(id) || id === 'caching' ? { type: 'mods/buy', id } : { type: 'agents/buy', id }
const rowOf = (id: Bought): string =>
  isRung(id) ? `[data-rung="${id}"]` : id === 'caching' ? '[data-upgrade="caching"]' : `[data-unlock="${id}"]`

/** A strap the shop sells, in its order. */
const SOLD_STRAPS = ['climbing', 'chestRig', 'racing', 'exo'] as const
const isStrap = (b: Bought): b is (typeof SOLD_STRAPS)[number] => (SOLD_STRAPS as readonly Bought[]).includes(b)

/**
 * One lever on its own: what to do and its price; a bought one also needs `needs` in the same set when not owned; one
 * that opens terminals, how many (`open`).
 */
interface Move {
  id: LeverId
  price: number
  buy: Bought | null
  needs: Bought | null
  open?: number
}

/** The terminals a set opens. */
const opens = (set: readonly Move[]): number => set.reduce((n, m) => n + (m.open ?? 0), 0)

/** A lever to pull: one move, or several pulled together, with the forecast they make. */
export interface Lever {
  ids: LeverId[]
  id: string // the ids joined by '+': 'terminal', 'swarm+climbing'
  says: string // what to do: "Buy the Swarm and the Climbing Harness, then fill harness 1 from its COOK IT recipe"
  why: string // what it costs: "$15,000 in the shop", "a point costs 0.93×"
  day: number | null // the forecast with it
  word: PaceWord | null
  sooner: number // stream days sooner than the desk as it stands
  /**
   * Hours of stream sooner that the last point lands, a part of a day counted. Regression (verify-money-w3t-r1): levers
   * were weighed by whole days alone, so a bench with $64,756, Fast off and the Swarm on sale said nothing was left to
   * buy, and played on, Fast published 0.9 of a day sooner (follower seed 6103, day 6).
   */
  hours: number
  saves: number // what it takes off the bill of the points still to build: Prompt Caching's, else 0
  // The model's points a day against the desk the bench opened with, and what a point costs on the lever's desk: of two
  // levers on the same day at the same price, the cheaper point and then the faster is named.
  pace: number
  cost: number
  price: number // paid now
  // What the shop has already taken today, on this bench: needOf weighs it with the price, so what is left of a lever
  // the player has started on is weighed on the same terms as the whole (verify-bench-w3o-r3).
  spent: number
  // Money a stream day less from chat, by the model: the hands type more prompts and chat waits (hands.ts). 0 when the
  // lever leaves the hands typing no more than the desk the bench opened with. The money rule's (afford) and the
  // order's: what the line says is `typing`.
  stream: number
  // Seconds a day the hands type on the lever's desk more than on the desk as it stands, by the model: what the line
  // says the lever adds (leverLine). Not `stream`, which charges the lever with a terminal or Fast already pulled on this
  // bench, so that the whole and what is left of a lever weigh the same: after "Turn on Fast" the Chest Rig, which then
  // takes typing off the hands, was said to add it (verify-lever-w3q-r1, personMic seed 5205's day 4).
  typing: number
  // A day of its tokens: the run's pace on the desk the bench opened with, sped up by what the lever does to each job,
  // at its price a point. Not by the jobs another terminal adds (fix-screens-w3i-r1, measure.ts: a second terminal took
  // 0.2x to 1.1x more money, not the 2x its speed would bill), nor by a terminal opened since the bench opened, so a
  // lever's need does not grow as its own terminal is opened: the screens unit's money rule, kept (needOf).
  daily: number
  // A stream day of the lever's desk in Regular, as one pair of hands runs it (MONEY_RULE.slack): what
  // the money in hand and a day's income carry before the lever is called affordable (needOf).
  carry: number
  // The same in the lever's own mode (Fast when it turns Fast on): what a lever that adds typing must be carried for,
  // with the income it leaves, or the run goes broke for it (afford).
  burn: number
  buy: Bought[] // what is bought in the shop, in order
  // What its button does now: nothing while a part is left to buy (it opens that part's shop row), and then the rest at
  // once. A terminal or Fast pays only with what is bought, so neither is pulled before it (verify-bench-w3o-r3: the
  // button opened the fourth terminal and turned on Fast, the money then carried the Conductor no more, and the player
  // was left with the parts that add typing).
  act: Action[]
  rest: Action[] // what the button does once nothing is left to buy: the terminal, Fast, the recipe, the head ring
  work: Action[] // what puts the harness to work: its recipe, and the Conductor on the head ring
  shop: string | null // the shop row of the first part to buy
}

const ORDINAL = ['first', 'second', 'third', 'fourth']

/** The harness the first terminal runs, by its number (1 to 3); null on a raw prompt, which has no recipe to fill. */
function chipOf(s: GameState): number | null {
  const chip = s.agents.terminals[0]?.chip ?? 1
  return chip > 0 && s.agents.harnesses[chip - 1] ? chip : null
}

const sameHarness = (a: Harness, b: Harness): boolean => a.head === b.head && a.slots.join() === b.slots.join()

/** The straps in the order the shop sells them. */
const STRAP_ORDER: readonly StrapId[] = ['lanyard', 'climbing', 'chestRig', 'racing', 'exo']
const wider = (a: StrapId, b: StrapId): StrapId => (STRAP_ORDER.indexOf(b) > STRAP_ORDER.indexOf(a) ? b : a)

/** A harness as a set of levers leaves it, the strap and the cards it then has, and whether its recipe was filled. */
interface Worked {
  h: Harness
  strap: StrapId
  cards: CardKind[]
  refill: boolean
}

/** A purchase that goes into a sleeve, so the recipe that puts it to work comes with it: the Swarm, the Planner, straps. */
const fills = (b: Bought): boolean => b !== 'conductor' && !isRung(b)

/**
 * Harness `h` as the levers of `set` leave it. A card or strap bought for a sleeve is put to work by the harness's own
 * recipe, as is the fill; the Conductor goes on the head ring, and a Conductor already there stays (the recipe of COOK
 * IT leaves the ring empty, SPELL_PRESETS, so a fill puts it back). The Conductor bought alone fills nothing, and a set
 * may fill beside it: the rest of a lever whose strap is bought and whose sleeves are still empty is its Conductor and
 * the fill (verify-bench-w3o-r3: the steps said only "Buy the Conductor, then put it on harness 1's head ring", and the
 * sleeves the first line said it would fill stayed empty).
 */
function worked(s: GameState, h: Harness, set: readonly Move[]): Worked {
  const a = s.agents
  const bought = set.flatMap((m) => (m.buy ? [m.buy] : []))
  const cards = [...a.cards, ...bought.filter((b): b is 'swarm' | 'planner' | 'conductor' => b === 'swarm' || b === 'planner' || b === 'conductor')]
  const strap = bought.reduce<StrapId>((x, b) => (isStrap(b) ? wider(x, b) : x), a.strap)
  const refill = set.some((m) => m.id === 'fill') || bought.some(fills)
  const base = refill ? presetHarness(h.spell, cards, strap) : { ...h, slots: [...h.slots] }
  const ring = base.head || h.head || set.some((m) => m.id === 'ring' || m.id === 'conductor')
  return { h: { ...base, head: ring && STRAPS[strap].head && cards.includes('conductor') }, strap, cards, refill }
}

/** The actions that leave harness `chip` as `to` does: its recipe filled, then the Conductor on its head ring. */
function workOf(chip: number, h: Harness, to: Worked): Action[] {
  const out: Action[] = []
  if (to.refill) out.push({ type: 'agents/spell', harness: chip, spell: h.spell, preset: true })
  if (to.h.head && (to.refill || !h.head)) out.push({ type: 'agents/head', harness: chip, on: true })
  return out
}

/** The levers the desk has left. */
function moves(s: GameState, now: Setup): Move[] {
  const out: Move[] = []
  // One more terminal, or two or three at once: a lever that opened one would otherwise leave another to be named next,
  // a desk the first line never described (build-lever-w3q item 1). A set holds one of them at most.
  const ids = ['terminal', 'terminals2', 'terminals3'] as const
  for (let k = 1; now.terms + k <= AGENTS.maxTerminals && k <= ids.length; k++)
    out.push({ id: ids[k - 1]!, price: 0, buy: null, needs: null, open: k })
  if (!now.fast) out.push({ id: 'fast', price: 0, buy: null, needs: null })
  // The rungs of the worker cap not owned yet, every one: a rung first weighed once the one before it is bought would
  // take the place of the lever the player is in the middle of (follow.test.ts).
  RUNGS.filter((id) => !owns(s, id)).forEach((id, i, left) =>
    out.push({ id, price: UPGRADES[id].price, buy: id, needs: i === 0 ? null : left[i - 1]! }),
  )
  const chip = chipOf(s)
  if (chip === null) return out
  const h = s.agents.harnesses[chip - 1]!
  const price = (id: UnlockId): number => UNLOCKS.find((u) => u.id === id)!.price
  // The Swarm, where the harness's recipe has a sleeve for it.
  if (unlockStatus(s, 'swarm') === 'open' && SPELL_PRESETS[h.spell].cards.includes('swarm'))
    out.push({ id: 'swarm', price: price('swarm'), buy: 'swarm', needs: null })
  if (unlockStatus(s, 'planner') === 'open' && SPELL_PRESETS[h.spell].cards.includes('planner'))
    out.push({ id: 'planner', price: price('planner'), buy: 'planner', needs: null })
  // A strap, or the Conductor, open now or once the one before it is bought in the same set. Not the Climbing Harness
  // on day 2 (the brief of build-bench-w3o: "The bench never names ... Climbing on day 2"; fix-person-w3m-r2: no card
  // for its sleeve). Bought with the Swarm it fills (Swarm, Builder, Builder: as long a job as two Builders), and the
  // person's next three days still earned less on 5 of 7 seeds (4241-4244): the build reached its next playtests sooner.
  // A part whose prerequisite is open, or is itself weighed here, so bought in the same set (the order of SOLD_STRAPS
  // puts each before the one that needs it): everything a step could open later is weighed now.
  const weighed = new Set<Bought>()
  for (const id of [...SOLD_STRAPS, 'conductor'] as const) {
    if (id === 'climbing' && s.clock.day <= 2) continue
    const u = UNLOCKS.find((x) => x.id === id)!
    const status = unlockStatus(s, id)
    const before = u.needs as (typeof SOLD_STRAPS)[number] | null
    if (status === 'open') out.push({ id, price: u.price, buy: id, needs: null })
    else if (
      status === 'locked' &&
      s.build.tier >= u.tier &&
      before &&
      (unlockStatus(s, before) === 'open' || weighed.has(before))
    )
      out.push({ id, price: u.price, buy: id, needs: before })
    else continue
    weighed.add(id)
  }
  // The Conductor owned and off the ring of the harness the terminals run.
  if (s.agents.cards.includes('conductor') && STRAPS[s.agents.strap].head && !h.head)
    out.push({ id: 'ring', price: 0, buy: null, needs: null })
  const fill: Move = { id: 'fill', price: 0, buy: null, needs: null }
  if (!sameHarness(worked(s, h, [fill]).h, h)) out.push(fill)
  return out
}

/** "a", "a and b", "a, b and c". */
const and = (parts: string[]): string =>
  parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`

const upper = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1)

/**
 * What to do, as one sentence, in the order it is done: what to buy, one shop row at a time, and then what the button
 * does at once, the terminal, Fast, the recipe and the ring (Lever.rest). verify-bench-w3o-r3: the line began "Open a
 * fourth terminal and buy ...", and the button did open it first.
 */
function saysOf(s: GameState, now: Setup, set: Move[], to: Worked | null): string {
  const L = LEVER_TEXT.levers
  const bought = set.flatMap((m) => (m.buy ? [m.buy] : []))
  const chip = chipOf(s)
  const h = chip === null ? null : s.agents.harnesses[chip - 1]!
  const free: string[] = []
  const k = opens(set)
  if (k === 1) free.push(fill(L.terminal, { nth: ORDINAL[now.terms] ?? 'another' }))
  else if (k > 1) free.push(fill(L.terminals, { nths: and(ORDINAL.slice(now.terms, now.terms + k)) }))
  if (set.some((m) => m.id === 'fast')) free.push(L.fast)
  const recipe = to?.refill && h ? fill(L.recipe, { n: chip!, spell: h.spell }) : null
  if (recipe) free.push(recipe)
  // A Conductor already on the ring stays there through the fill (workOf puts it back): nothing to say of it. "It" only
  // straight after "Buy the Conductor".
  if (to?.h.head && h && !h.head)
    free.push(recipe ? L.ringToo : fill(free.length === 0 && bought.includes('conductor') ? L.ringIt : L.ring, { n: chip! }))
  if (bought.length === 0) return upper(and(free))
  const buy = upper(fill(L.buy, { names: and(bought.map((b) => L.names[b])) }))
  return free.length === 0 ? buy : `${buy}, ${fill(L.then, { recipe: and(free) })}`
}

/** Seconds a day more typed before chat pays less than it does: within the model's noise, the stream holds. */
const SAME_TYPING_SEC = 5

/**
 * Every lever the desk has left, and every set of them pulled together, each with the forecast it would make for one
 * pair of hands, measured from `from` (the desk as the bench opened, whose pace yesterday was). verify-teach-w3g-r1:
 * weighed one at a time, the levers missed a pair that did far more together. A set is kept only when it makes this
 * desk faster, and only when each of its levers adds speed or saves typing on top of the rest. Null when there is no
 * forecast.
 *
 * A lever is the desk it leads to: its day, the typing it adds and its day of tokens are read off that desk against the
 * one the bench opened with, never off how far along it the player is, so what is left of a lever once a part is bought
 * makes the same day at the same cost as the whole did (verify-bench-w3o-r3).
 */
export function levers(s: GameState, from: Setup): Lever[] | null {
  const f = forecast(s)
  if (!f || f.built) return null
  const now = setupOf(s)
  const base = Math.max(pointsPerSec(from), 1e-12)
  const rateNow = pointsPerSec(now)
  const at = dayAt(s, f.perDay * (rateNow / base))
  const end = lastPointIn(s, f.perDay * (rateNow / base))
  const hoursTo = (perDay: number): number => {
    const x = lastPointIn(s, perDay)
    return end !== null && x !== null ? (end - x) * STREAM_HOURS : 0
  }
  const all = moves(s, now)
  const chip = chipOf(s)
  const L = LEVER_TEXT.levers
  const typedNow = typingOf(now, from, f.perDay)
  const income = streamIncome(s)
  const left = workBetween(s.build.points, TOTAL_POINTS)
  const spent = s.money.today.spent.upgrades
  const h = chip === null ? null : s.agents.harnesses[chip - 1]!
  // A sleeve left empty that the recipe fills: a strap bought on this bench, its sleeves not filled yet. Every change to
  // the harness then fills them, as the strap bought with it did (worked: a strap's purchase fills), so what is left of a
  // lever is weighed against the same levers the whole was, and none that leaves a sleeve empty comes in between
  // (verify-bench-w3o-r3: with the Chest Rig bought and its sleeve empty, "Buy the Conductor, then put it on harness 1's
  // head ring" took the place of the fill the first line had said).
  const fillMove = all.find((m) => m.id === 'fill')
  const gaps =
    !!h && !!fillMove && worked(s, h, [fillMove]).h.slots.some((c, i) => c !== null && h.slots[i] === null)
  /** The harness a set leaves, when it changes the harness: a purchase, the fill, the ring. */
  const workedBy = (set: readonly Move[]): Worked | null =>
    h && set.some((m) => m.buy || m.id === 'fill' || m.id === 'ring') ? worked(s, h, set) : null
  const pulled = (set: Move[]): Setup => {
    const x = { ...now }
    x.terms += opens(set)
    if (set.some((m) => m.id === 'fast')) x.fast = true
    for (const m of set) if (m.buy && isRung(m.buy)) x.cap = Math.max(x.cap, UPGRADES[m.buy].workers!)
    const to = workedBy(set)
    if (to) {
      x.h = to.h
      x.conductor = to.h.head
    }
    return x
  }
  const out: Lever[] = []
  for (const set of setsOf(all)) {
    const ids = set.map((m) => m.id)
    // A bought part that needs the one before it, without it; or a fill beside a purchase that fills by itself.
    if (set.some((m) => m.needs && !ids.includes(m.needs))) continue
    if (ids.includes('fill') && set.some((m) => m.buy && fills(m.buy))) continue
    if (gaps && !workedBy(set)?.refill && set.some((m) => m.buy || m.id === 'ring')) continue
    // A strap whose new sleeves the recipe leaves empty: no card owned goes there (fix-person-w3m-r2: Climbing on day
    // 2, with only a Builder owned, was never used by a person, "no card owned for the new sleeve").
    const bought = set.flatMap((m) => (m.buy ? [m.buy] : []))
    const to = workedBy(set)
    if (to && bought.some(isStrap))
      if (to.h.slots.slice(STRAPS[s.agents.strap].slots).every((c) => c === null)) continue
    const x = pulled(set)
    const rate = pointsPerSec(x)
    if (rate <= rateNow * (1 + 1e-3)) continue
    // Each lever in a set adds speed on top of the rest, or keeps the hands from typing more than the rest would make
    // them (the Climbing Harness beside the Swarm: a job as long as two Builders', so no more prompts than now).
    const typed = typingOf(x, from, f.perDay)
    // One that another in the set needs earns its place through that one. Regression (build-money-w3t): the Cubicles with
    // the Warehouse in the set "added nothing", so the pair was never weighed until the Cubicles were bought, and the
    // next line then named a desk the first never described.
    const idle = (mv: Move): boolean => {
      if (set.some((o) => o.needs === mv.buy && mv.buy !== null)) return false
      const rest = pulled(set.filter((o) => o !== mv))
      return pointsPerSec(rest) >= rate * (1 - 1e-3) && typingOf(rest, from, f.perDay) <= typed + SAME_TYPING_SEC
    }
    if (set.length > 1 && set.some(idle)) continue
    const ratio = rate / base
    const day = dayAt(s, f.perDay * ratio)
    const price = set.reduce((a, m) => a + m.price, 0)
    const xc = measure(x).costPerPoint
    const cpp = measure(now).costPerPoint
    const point = xc / cpp
    const why = [
      ...(price > 0 ? [fill(L.shop, { price: fmtMoney(price) })] : []),
      ...(Math.abs(point - 1) >= 0.02 ? [fill(L.point, { point: times(point, 2) })] : []),
    ]
    const free: Action[] = [
      ...Array.from({ length: opens(set) }, () => ({ type: 'agents/open' }) as const),
      ...(ids.includes('fast') ? [{ type: 'agents/fast', on: true } as const] : []),
    ]
    const work = to && chip !== null && h ? workOf(chip, h, to) : []
    const rest = [...free, ...work]
    out.push({
      ids,
      id: ids.join('+'),
      says: saysOf(s, now, set, to),
      why: why.length > 0 ? why.join(', ') : L.samePoint,
      day,
      word: wordOf(day),
      sooner: at !== null && day !== null ? at - day : 0,
      hours: hoursTo(f.perDay * ratio),
      saves: 0,
      pace: ratio,
      cost: xc,
      price,
      spent,
      ...billOf(x, from, f.perDay, income, left),
      typing: typed - typedNow,
      buy: bought,
      act: bought.length > 0 ? [] : rest,
      rest,
      work,
      shop: bought.length > 0 ? rowOf(bought[0]!) : null,
    })
  }
  const caching = cachingOf(s, now, from, f.perDay, income)
  return caching ? [...out, { ...caching, day: at, word: wordOf(at) }] : out
}

/** The hours of a stream, noon to midnight. */
const STREAM_HOURS = (CLOCK.liveSec * CLOCK.minPerSec) / 60

/**
 * Prompt Caching, while what it takes off the points still to build is more than it costs: it builds no faster, and
 * where money is the limit a cheaper point is more points. Null once it no longer pays for itself.
 */
function cachingOf(s: GameState, now: Setup, from: Setup, perDay: number, income: number): Lever | null {
  if (owns(s, 'caching')) return null
  const price = UPGRADES.caching.price
  const x = { ...now, price: MODS.cachedPrice }
  const cost = measure(x).costPerPoint
  const left = workBetween(s.build.points, TOTAL_POINTS)
  const saves = left * (measure(now).costPerPoint - cost)
  if (saves <= price) return null
  return {
    ids: ['caching'],
    id: 'caching',
    says: upper(fill(LEVER_TEXT.levers.buy, { names: LEVER_TEXT.levers.names.caching })),
    why: fill(LEVER_TEXT.levers.shop, { price: fmtMoney(price) }),
    day: null,
    word: null,
    sooner: 0,
    hours: 0,
    saves,
    pace: pointsPerSec(now) / Math.max(pointsPerSec(from), 1e-12),
    cost,
    price,
    spent: s.money.today.spent.upgrades,
    ...billOf(x, from, perDay, income, left),
    typing: 0,
    buy: ['caching'],
    act: [],
    rest: [],
    work: [],
    shop: rowOf('caching'),
  }
}

/**
 * Every set of moves worth weighing: one move that opens terminals at most, the straps and the worker cap's rungs each in
 * their order (a later one needs the ones before it), and any of the rest.
 */
function setsOf(all: readonly Move[]): Move[][] {
  const ladder = (is: (m: Move) => boolean): Move[][] => {
    const steps = all.filter(is)
    return [[], ...steps.map((_, i) => steps.slice(0, i + 1))]
  }
  const strap = (m: Move): boolean => m.buy !== null && isStrap(m.buy)
  const rung = (m: Move): boolean => m.buy !== null && isRung(m.buy)
  const terminals: Move[][] = [[], ...all.filter((m) => m.open).map((m) => [m])]
  const rest = all.filter((m) => !m.open && !strap(m) && !rung(m))
  const free = Array.from({ length: 1 << rest.length }, (_, bits) => rest.filter((_m, i) => bits & (1 << i)))
  const out: Move[][] = []
  for (const t of terminals)
    for (const f of free)
      for (const st of ladder(strap)) for (const r of ladder(rung)) if (t.length + f.length + st.length + r.length > 0) out.push(all.filter((m) => t.includes(m) || f.includes(m) || st.includes(m) || r.includes(m)))
  return out
}

/** What a desk bills by the bench's money rule (needOf, afford): a lever's desk, or the desk as it stands. */
type Bill = Pick<Lever, 'stream' | 'daily' | 'carry' | 'burn'>

/**
 * What desk `x` bills, against the desk `from` the bench opened with (whose pace is `perDay` agents' points a day), with
 * `income` the last stream's from chat and `left` the points still to build: a day never bills more than those cost.
 * Regression (fix-money-w3t-r1): with 402 points left, "Turn on Fast" asked for $114,413 in hand. Every figure reads `x` and the opening only, so the whole of a lever and what is
 * left of it once a part is bought or a terminal is open bill the same.
 */
function billOf(x: Setup, from: Setup, perDay: number, income: number, left: number): Bill {
  const typed = typingOf(x, from, perDay)
  // The typing it adds a day: over the desk the bench opened with, and the terminals' and Fast's over the same desk
  // with the bench's opening terminals and mode, so a terminal pulled beside the Chest Rig counts as what it is, more
  // prompts to type. Both read the lever's desk and the opening only, so what is left of a lever once a terminal is
  // open costs what the whole did (measured against the desk as it stands, Fast beside four open terminals would read
  // cheaper than in the whole set that opened them, and could be named next, past the desk the first line described).
  const bare = { ...x, terms: from.terms, fast: from.fast }
  const more = Math.max(typed - typingOf(from, from, perDay), typed - typingOf(bare, from, perDay))
  const xc = measure(x).costPerPoint
  const base = Math.max(pointsPerSec(from), 1e-12)
  // A day of desk `y`: what the hands would make on it at the run's pace, never more than full tilt or what is left.
  const dayOn = (y: Setup): number =>
    measure(y).costPerPoint *
    Math.min(left, deskRate(y) * CLOCK.liveSec, MONEY_RULE.slack * perDay * (pointsPerSec(y) / base))
  return {
    // Costly by the typing, whatever chat paid yesterday (a dead stream's $0 is no licence to type more).
    stream: more > SAME_TYPING_SEC ? Math.max(1, Math.round(income * (1 - streamShare(more)))) : 0,
    daily: Math.min(left, perDay * (pointsPerSec({ ...x, terms: Math.min(x.terms, from.terms) }) / base)) * xc,
    carry: dayOn({ ...x, fast: false }),
    burn: dayOn(x),
  }
}

/** What the last stream earned from chat (subs, donations, sponsors, mail): what more typing takes a share of. */
function streamIncome(s: GameState): number {
  const m = s.money.yesterday
  return m ? earnedOf(m) : 0
}

/** A lever the player cannot pay for yet: what it needs in hand, what there is, and what the last stream earned. */
export interface Wanting {
  lever: Lever
  need: number
  have: number
  earned: number
  /**
   * With Fast on and a desk that burns more than the money and a day's income carry: what a point costs in Regular
   * against Fast, so the same money builds more. Null in Regular, and while the money carries Fast.
   */
  regular: number | null
}

/** What publishing one day sooner needs, when no lever the money carries gets there: the build's share a day. */
export interface Needs {
  day: number // the day it would publish on
  share: number // the build's share a stream day it takes, 0 to 1
  pace: number // the share a day the run makes now
}

/** What the bench says under the pace: today's changes, and the lever to pull. */
export interface Advice {
  /**
   * The forecast with the changes made on this bench, when they changed it, and the gauge that made it later. `stopped`:
   * today's strap has no Builder, so it builds nothing at all.
   */
  today: { day: number | null; word: PaceWord | null; later: LaterBy | null; sooner: LaterBy | null; stopped: boolean } | null
  /**
   * The lever, or set of levers, the money carries that brings the publish day soonest for one pair of hands and leaves
   * the stream as it is: the bench's advice.
   */
  lever: Lever | null
  /** Late, and no lever that keeps the stream is affordable: the one of them that needs the least, and what it lacks. */
  wanting: Wanting | null
  /**
   * No lever named, and levers that bring the day sooner by adding prompts to type while chat waits: never advice, and
   * the line says which they are and what they cost the stream (costlyLine). `paid`: the money in hand and a day's
   * income carry one of them.
   */
  costly: { kinds: string[]; paid: boolean } | null
  /**
   * No lever named. `full`: every terminal is open, Fast is on and nothing on sale builds faster. `close`: the last point
   * lands within the day and nothing brings it an hour sooner. Null when a lever is only out of reach.
   */
  maxed: 'full' | 'close' | null
  /** No lever named: what a day one day sooner takes, against what the run makes. */
  needs: Needs | null
  /**
   * The changes made on this bench (the desk, the shop) leave a desk the money in hand and a day's income no longer
   * carry all day, by the rule a lever is named by, where the desk the bench opened with was carried: what it needs.
   */
  short: { need: number; have: number } | null
}

/** A desk's bill with what is paid for it in the shop, now and already today: what the money rule weighs. */
type Priced = Bill & Pick<Lever, 'price' | 'spent'>

/**
 * What the money rule asks (needOf). `priced`, `free`: the share of a day's tokens in hand at the open, for a lever with a
 * price and a free one. `slack`: a day of the lever's desk is what the model's hands make on it, times this. It was the
 * desk at full tilt, every terminal running all day, until one prompt kept a terminal busy three times as long
 * (build-money-w3t): players sat on $100,000 to $200,000 for four days "short" of a Fast one pair of hands could not have
 * burned it on. More than 1 leaves money lying about; under it the bench names desks that run dry: at 0.6 a beginner was
 * out a day sooner and woke with no money for a job on 2.5 mornings a run where it did on 1.3 (seeds 6101-6112). A night
 * that burns it all is the game; the morning after says what gets a job going (wayBack.ts). Turn it with
 * scripts/balance/streamer-money.ts (BENCH.slack=...).
 */
export const MONEY_RULE = { priced: 1 / 2, free: 1 / 8, slack: 1 }

/**
 * The money a lever needs in hand to run, by the bench's rule: a day of its tokens within the money and a day's income,
 * its price on top, and in hand at the open enough of the day's tokens to carry its start, when the jobs bill before
 * the income has come in. A day of its tokens is the run's pace as the lever changes it, at its price a point
 * (Lever.daily): the money has to pay for the points the desk makes now before a lever can add any. Where the money
 * cannot pay the run's own pace (a stream that died with $196 left), no lever can add speed, and none is called
 * affordable. The rule is the screens unit's, kept as it was (build-bench-w3o's brief): what a lever costs the stream
 * is not taken off the day's income here (a lever that costs it is never named: advice).
 *
 * The start of the day: a lever with a price is paid from the money in hand at the open, and keeps half a day of its
 * tokens beside it (verify-teach-w3g-r1 sent a careful player with $17,705 to a $15,000 worker cap, and the next day's
 * jobs starved at $1). A free lever leaves the money in hand as it is, and keeps an eighth (MONEY_RULE). verify-screens-w3i-r2:
 * at half a day, the bench told careful players who buy nothing, on 8 of 15 day 1 nights, that a free second terminal
 * was $5,451 short, while opened anyway it came sooner on 15 of 16 such benches and waited 0 s for money on 14. What
 * the shop took on this bench already counts as a price paid (Lever.spent): the money in hand at the open is down by
 * it all the same, and so a lever weighs the same once a part of it is bought as it did whole (verify-bench-w3o-r3:
 * with the Chest Rig bought, the Conductor alone needed $50,588 at $46,037 after the whole set had needed $53,420 at
 * $54,037, and the bench stopped naming it).
 *
 * The end of the day: the money in hand and a day's income carry the lever's desk all day at full tilt in Regular, its
 * cheapest mode, every terminal running (Lever.carry). Where they cannot, money is the limit (user, 2026-12-14: "money
 * is your primary limit"), and a lever that spends it faster builds less. land-screens-w3i held a93e080 on it: a
 * careful player with $13,684 and Fast on was told a second terminal was affordable; opened, its jobs waited 135 s for
 * money, and the publish day came 2 days later.
 */
export const needOf = (l: Priced, income: number, start = true): number =>
  l.price +
  Math.max(
    start ? l.daily * (l.price + l.spent > 0 ? MONEY_RULE.priced : MONEY_RULE.free) : -Infinity,
    l.daily - income,
    l.carry - income,
  )

/**
 * What a lever needs in hand to be named, by `naming`: the money rule (needOf); and for a lever that adds typing under
 * `any`, also that the run does not go broke for it (build-lever-w3q's brief: "Income lost on the way is a cost to
 * state, not a veto, unless the run goes broke for it"): the money in hand and the income the lever leaves (a day's
 * income less its cost to the stream) carry its desk all day at full tilt in its own mode. needOf carries it in Regular,
 * and the person's day after "Open a second terminal, turn on Fast and buy the Swarm" ran its money out within two
 * minutes: it built 519 points where the same desk with the money topped up built 1,302, and the next bench said day
 * 19 where the lever had said 10 (person seed 5702, notes/build-lever-w3q.md).
 */
export function afford(l: Priced, income: number, naming: Naming = NAMING, start = true): number {
  if (naming === 'paid') return needOf(l, Math.max(0, income - l.stream), start)
  if (naming === 'keeps' || l.stream === 0) return needOf(l, income, start)
  return Math.max(needOf(l, income, start), needOf({ ...l, carry: l.burn }, Math.max(0, income - l.stream), start))
}

/**
 * Which levers the advice may name: only those that leave the stream as it is (`keeps`, wave 3o's rule); any that
 * brings the day sooner, with what it costs the stream said in its line (`any`); or any, the money rule weighing a
 * lever that costs the stream with the income it leaves (`paid`). scripts/balance/lever-publish.ts asks for each, to
 * measure each by the day the run then publishes.
 *
 * The bench names by `any`: the score is the day of publishing, and measured to the end (lever-publish.ts, seeds
 * 4201-4208 and 5301-5308, notes/lever-to-publishing.md) a lever that adds typing brought the person's publishing day
 * sooner on nearly every bench and never cost it a dead stream, while wave 3o's `keeps` named nothing on the first
 * night and day 2, where a second terminal alone brought the day 10 to 11 days sooner. The income lost on the way is
 * said in the line, not a veto, unless the run goes broke for it (build-lever-w3q's brief; afford).
 */
export type Naming = 'keeps' | 'any' | 'paid'
export const NAMING: Naming = 'any'

/**
 * The advice under the forecast, whatever its word (user, 2026-12-19: "let's not have a time limit or fail state": the
 * score is the day, and an On time forecast with a lever that brings it sooner is not where the score wants it;
 * play3-season: "On time names no lever"). The advice is the lever the money carries all day (needOf) that brings the
 * publish day soonest by the model, then the cheaper in the shop, the cheaper point and the faster; under `keeps` only
 * one that adds no typing. A lever that adds typing says so in its line (leverLine). With none the money carries, the
 * one of them that needs the least money, with what it lacks and what earns it, whatever the word (verify-bench-w3o-r3:
 * an On time bench said Fast would bring the day sooner once chat pays for it, and nothing of the Conductor out of
 * reach beside it); under `keeps`, the ones that would bring it sooner by adding typing, by name with that cost
 * (costlyLine). And what one day sooner needs.
 */
export function advice(s: GameState, from: Setup, naming: Naming = NAMING): Advice | null {
  const f = forecast(s)
  const list = levers(s, from)
  if (!f || !list) return null
  const now = setupOf(s)
  const ratio = paceRatio(now, from)
  const changed = Math.abs(ratio - 1) > 1e-3
  const todayDay = changed ? dayAt(s, f.perDay * ratio) : null
  const later = changed && todayDay !== null && f.day !== null && todayDay > f.day ? laterBy(now, from) : null
  const soonerBy = changed && todayDay !== null && f.day !== null && todayDay < f.day ? unseen(now, from) : null
  const today = changed ? { day: todayDay, word: wordOf(todayDay), later, sooner: soonerBy, stopped: !runnable(now.h) } : null
  const at = today ?? f
  const m = s.money.yesterday
  const income = m ? Object.values(m.income).reduce((x, y) => x + y, 0) - m.spent.gacha : 0
  const have = s.money.balance + s.money.credit
  const short = shortOf(s, from, income, have, naming)
  const none = { today, lever: null, wanting: null, costly: null, maxed: null, needs: null, short }
  // Nothing can start or go on for want of money: there is nothing to burn yet, and the way back says what there is to do
  // (wayBack.ts benchBack). Regression (verify-money-w3t-r1): three jobs on hold, $685 in hand, and the bench said the
  // next thing to burn money on was a fourth terminal.
  if (at.day === null || outOfTokens(s)) return none
  const sooner = list.filter((l) => l.day !== null && (l.day < at.day! || l.hours >= 1 || l.saves > 0))
  const keeps = naming === 'keeps' ? sooner.filter((l) => l.stream === 0) : sooner
  const affordable = (l: Lever): boolean => afford(l, income, naming) <= have
  // Of two on the same day, the one that leaves the stream as it is: what the other costs chat is a cost with nothing
  // bought by it (lever-to-publishing.md: on personMic's day-6 benches the Conductor's set beat Fast's by 1.6 days).
  const typed = (l: Lever): number => (l.stream > 0 ? 1 : 0)
  // Of those that leave the day where it is, the one that lands the last point most hours sooner.
  const inDay = (x: Lever, y: Lever): number => (x.day === at.day ? Math.round(y.hours) - Math.round(x.hours) : 0)
  const order = (x: Lever, y: Lever): number =>
    x.day! - y.day! || inDay(x, y) || typed(x) - typed(y) || x.price - y.price || x.cost - y.cost || y.pace - x.pace
  const lever = keeps.filter(affordable).sort(order)[0] ?? null
  if (lever) return { ...none, lever }
  const needs = needsOf(s, at.day, f.perDay * ratio)
  // Under `keeps`, with no lever named, the ones that would bring it sooner at a cost to the stream, by name and with
  // that cost, and never as advice (verify-bench-w3o-r2: an On time bench with only such a lever in reach named nothing).
  const dear = naming === 'keeps' ? sooner.filter((l) => l.stream > 0) : []
  const costly = dear.length > 0 ? { kinds: kindsOf(s, dear), paid: dear.some(affordable) } : null
  // The one to save for: the one that needs the least money (under `keeps`, of those that keep the stream).
  const need = (l: Lever): number => afford(l, income, naming)
  const least = [...keeps].sort((x, y) => need(x) - need(y) || x.day! - y.day! || y.pace - x.pace)[0]
  const end = lastPointIn(s, f.perDay * ratio)
  const maxed =
    sooner.length > 0
      ? null
      : end !== null && end <= 1
        ? 'close'
        : now.terms >= AGENTS.maxTerminals && now.fast && !(capped(now) && !owns(s, 'workers32'))
          ? 'full'
          : null
  if ((naming === 'keeps' && at.word !== 'late') || !least) return { ...none, costly, maxed, needs }
  // Money is the limit: what earns it, and with Fast on the cheaper point (the brief of fix-screens-w3i-r3: "Where money
  // held the build back, give the other kind of advice: income ... or a cheaper point").
  const left = workBetween(s.build.points, TOTAL_POINTS)
  const hot = now.fast && afford({ ...billOf(now, from, f.perDay, income, left), price: 0, spent: 0 }, income, naming, false) > have
  const regular = hot ? measure({ ...now, fast: false }).costPerPoint / measure(now).costPerPoint : null
  const wanting = { lever: least, need: need(least), have, earned: m ? earnedOf(m) : 0, regular }
  return { ...none, wanting }
}

/**
 * Whether a terminal opened or Fast turned on at this bench left a desk the money cannot run all day, once the shop has
 * taken what it took: today's desk weighed by the end of the day of the rule a lever is named by (afford: the money in
 * hand and a day's income carry the desk all day at full tilt), where the desk the bench opened with was carried by the
 * money it opened with. verify-lever-w3q-r1: on personMic seed 5206's day 2 the bench named the second, third and
 * fourth terminals with $37,475 in hand; the shop then took $28,000 (Auto-Spin, the Planner, the Tester), four
 * terminals ran the money to $2, jobs waited for it, and the stream died at 199 s, and nothing on the bench had said
 * so. Measured on the person's and personMic's own benches (seeds 5201-5208, days 2-12), the bench's lever taken and
 * then their own shop (notes/fix-lever-w3q-r1/shopshort.ts): said on 16 benches, whose jobs then waited 139 s a day for
 * money on the mean (the dead stream among them), and on none of the other 118, whose jobs waited 0 s. Their own shop
 * alone: said on none of 176. Not for a purchase alone, nor with the start of the day's share
 * (MONEY_RULE): a careful player's purchases on its one terminal were called short on 12 of 88 benches (46 with MONEY_RULE), and
 * its jobs then waited 3 s a day: at full tilt a terminal runs more jobs than one pair of hands sends it, and only more
 * terminals or Fast bring the desk near that.
 */
function shortOf(s: GameState, from: Setup, income: number, have: number, naming: Naming): Advice['short'] {
  const f = forecast(s)
  if (!f) return null
  const now = setupOf(s)
  if (now.terms <= from.terms && (!now.fast || from.fast)) return null
  const spent = s.money.today.spent.upgrades
  const left = workBetween(s.build.points, TOTAL_POINTS)
  const bill = (x: Setup): number =>
    afford({ ...billOf(x, from, f.perDay, income, left), price: 0, spent }, income, naming, false)
  if (bill(from) > have + spent) return null
  const need = bill(now)
  return need > have ? { need, have } : null
}

/**
 * What the levers are, by name, for the line that says they add typing: each that brings the day sooner on its own, in
 * the order the bench weighs them ("a third terminal", "Fast", "the Swarm"); with none on its own, the parts of the
 * sets that do (play3-season and verify-bench-w3o-r2: "Each lever that brings it sooner ..." said "lever", a word the
 * bench explains nowhere).
 */
function kindsOf(s: GameState, sooner: readonly Lever[]): string[] {
  const L = LEVER_TEXT.levers
  // One more terminal stands for the rest: "a second terminal", not "the second and third terminals" beside it.
  const one = sooner.filter((l) => !l.ids.some((id) => id === 'terminals2' || id === 'terminals3'))
  const alone = one.filter((l) => l.ids.length === 1)
  const ids = [...new Set((alone.length > 0 ? alone : one).flatMap((l) => l.ids))]
  const chip = chipOf(s)
  const spell = chip === null ? '' : s.agents.harnesses[chip - 1]!.spell
  const terms = s.agents.terminals.length
  return ids.map((id) =>
    id === 'terminal' || id === 'terminals2' || id === 'terminals3'
      ? fill(L.terminal, { nth: ORDINAL[terms] ?? 'another' }).replace(/^open /, '')
      : id === 'fast'
        ? LEVER_TEXT.kinds.fast
        : id === 'fill' || id === 'ring'
          ? fill(LEVER_TEXT.kinds[id], { spell })
          : L.names[id],
  )
}

/** "A third terminal, Fast or the Swarm would bring the day sooner, but each adds prompts to type while chat waits." */
export function costlyLine(c: { kinds: string[]; paid: boolean }): string {
  const k = c.kinds
  const kinds = k.length < 2 ? k.join('') : `${k.slice(0, -1).join(', ')} or ${k[k.length - 1]}`
  const each = k.length < 2 ? LEVER_TEXT.costlyIt : LEVER_TEXT.costlyEach
  return fill(c.paid ? LEVER_TEXT.costly : LEVER_TEXT.costlyUnpaid, { kinds: upper(kinds), each, them: k.length < 2 ? 'it' : 'them' })
}

/** A gauge that can make the day later: Speed, Hands (more prompts for the same points), or Cost under the worker cap. */
export type LaterBy = 'speed' | 'hands' | 'cost'

/**
 * Which gauge made today's desk slower than the opening one: the first that got worse by more than half a percent, or
 * failing that, the first that got worse at all. Cost counts only while the worker cap holds the desk: the cap's
 * agents make fewer points when each costs more agent time (hands.ts capRate). fix-bench-w3o-r2: with a Conductor on
 * and the cap of 4, a Swarm put in made the day later and the line named no gauge (Hands read 0 both ways).
 */
function laterBy(now: Setup, from: Setup): LaterBy | null {
  const [a, b] = [measure(now), measure(from)]
  const worse: [LaterBy, number][] = [
    ['hands', a.handsPer1000 / Math.max(b.handsPer1000, 1e-9)],
    ['speed', b.perSec / Math.max(a.perSec, 1e-9)],
    ['cost', capped(now) ? a.costPerPoint / Math.max(b.costPerPoint, 1e-9) : 1],
  ]
  return (worse.find(([, x]) => x > 1.005) ?? worse.find(([, x]) => x > 1))?.[0] ?? null
}

/**
 * The gauge that made today's desk faster, when only the harness changed and no gauge, as printed, reads better than
 * the opening desk's: the change is under what the gauges print, and it still crossed a whole day
 * (verify-bench-w3o-r3: every gauge read the same or worse and the day came one sooner). Null when a printed gauge
 * shows it, or when a terminal, Fast, the worker cap or the price changed too (each shows where it is set).
 */
function unseen(now: Setup, from: Setup): LaterBy | null {
  if (now.terms !== from.terms || now.fast !== from.fast || now.cap !== from.cap || now.price !== from.price) return null
  const [a, b] = [measure(now), measure(from)]
  const P = GAUGE_PLACES
  const r = (x: number, places: number): number => +x.toFixed(places)
  const seen =
    r(a.perSec, P.speed) > r(b.perSec, P.speed) ||
    r(a.costPerPoint, P.cost) < r(b.costPerPoint, P.cost) ||
    r(a.handsPer1000, P.hands) < r(b.handsPer1000, P.hands)
  if (seen) return null
  const better: [LaterBy, number][] = [
    ['speed', a.perSec / Math.max(b.perSec, 1e-9)],
    ['hands', b.handsPer1000 / Math.max(a.handsPer1000, 1e-9)],
    ['cost', capped(now) ? b.costPerPoint / Math.max(a.costPerPoint, 1e-9) : 1],
  ]
  const best = better.sort((x, y) => y[1] - x[1])[0]!
  return best[1] > 1 ? best[0] : null
}

/**
 * The build's share a stream day that publishes one day sooner than `day`, against the share the run makes now (`perDay`
 * agents' points a day): what the day needs. Null when no pace gets there (the stamps alone take the days left).
 */
function needsOf(s: GameState, day: number, perDay: number): Needs | null {
  const want = day - 1
  if (want < s.clock.day) return null
  const fast = dayAt(s, TOTAL_POINTS * 100)
  if (fast === null || fast > want) return null
  let lo = perDay
  let hi = TOTAL_POINTS * 100
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    const d = dayAt(s, mid)
    if (d !== null && d <= want) hi = mid
    else lo = mid
  }
  return { day: want, share: hi / TOTAL_POINTS, pace: perDay / TOTAL_POINTS }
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

/**
 * The first night's: what the lever to save for needs and what earns it, without the shortfall or, with Fast on, the
 * cheaper point in Regular, which the next bench says (verify-lever-w3q-r1: broke with Fast on, the first night was five
 * dense sentences at 1280x720, and the Fast sentence a second thing to do on a night that names one).
 */
export const nightWantingLine = (w: Wanting): string =>
  fill(LEVER_TEXT.nightShort, { need: fmtMoney(w.need), earned: fmtMoney(w.earned) })

/** "This desk needs $40,000 in hand so the money lasts the day: $12,000 short." */
export const shortLine = (x: { need: number; have: number }): string =>
  fill(LEVER_TEXT.deskShort, { need: fmtMoney(x.need), missing: fmtMoney(Math.max(1, x.need - x.have)) })

/** "1 day sooner", "3 days sooner"; within the same day, "5 hours sooner". */
const soonerText = (l: Lever): string => {
  if (l.sooner >= 1) return fill(l.sooner === 1 ? LEVER_TEXT.soonerOne : LEVER_TEXT.soonerMany, { n: l.sooner })
  const n = Math.max(1, Math.round(l.hours))
  return fill(n === 1 ? LEVER_TEXT.soonerHour : LEVER_TEXT.soonerHours, { n })
}

/** Whether doing what a lever says leaves the hands more to type than the desk as it stands: what its line then says. */
export const addsTyping = (l: Lever): boolean => l.typing > SAME_TYPING_SEC

/**
 * A lever's line: what to do, the day it makes and how much sooner, and what it costs; and when it adds typing to the
 * desk as it stands, that it does and that chat pays less while you type (measured to publishing, the income of a
 * stream day fell on every bench a lever that adds typing was taken on: notes/lever-to-publishing.md).
 */
export function leverLine(l: Lever): string {
  if (l.saves > 0) return fill(LEVER_TEXT.saver, { says: l.says, why: l.why, saves: fmtMoney(Math.round(l.saves / 1000) * 1000) })
  const line = fill(LEVER_TEXT.lever, { says: l.says, day: l.day ?? '', sooner: soonerText(l), why: l.why })
  return addsTyping(l) ? `${line} ${LEVER_TEXT.typingCost}` : line
}

/** No lever left: the whole desk is on, or the last points land within the day. '' when neither is so. */
export const maxedLine = (m: Advice['maxed']): string => (m === null ? '' : m === 'full' ? LEVER_TEXT.maxed : LEVER_TEXT.close)

/** What a day sooner needs, against this pace: "Day 9 needs about 1.3× this pace.", or "a little more" under 1.05×. */
export function needsLine(n: Needs): string {
  const x = times(n.share / Math.max(n.pace, 1e-12))
  return fill(+x <= 1 ? LEVER_TEXT.needsClose : LEVER_TEXT.needs, { day: n.day, x })
}

/**
 * "With today's changes: about day 16.", and when later, the gauge that made it so. With no day: a strap with no Builder
 * (verify-bench-w3o-r1: a run 475 points in, its harness emptied, heard "still nothing built"), or nothing built yet.
 */
export function todayLine(t: {
  day: number | null
  later?: LaterBy | null
  sooner?: LaterBy | null
  stopped?: boolean
}): string {
  if (t.day === null) return t.stopped ? LEVER_TEXT.todayStopped : LEVER_TEXT.todayNone
  const line = fill(LEVER_TEXT.today, { day: fmtInt(t.day) })
  if (t.later) return `${line} ${LEVER_TEXT.later[t.later]}`
  return t.sooner ? `${line} ${LEVER_TEXT.soonerBy[t.sooner]}` : line
}

// ---------- a layout the money cannot run ----------

/**
 * The layout the bench goes live with puts Gacha Gamblor on stream and the money cannot run it: no ball by hand, or
 * Auto-Spin (owned and on) stops under what there is. Why, with the sums, and that Deadwatch is free; null when the
 * machine can run (play-w3f: a broke player's Gacha layout went live idle and only the board's small print said why).
 */
export function idleGachaLines(s: GameState): string[] | null {
  if (!(onAir(s.desk).share.gacha > 0)) return null
  const have = s.money.balance
  const g = s.gacha
  const T = IDLE_GACHA_TEXT
  const deadwatch = fill(T.deadwatch, { key: keyCap('deadwatch') })
  if (have < g.bet) return [fill(T.ball, { bet: fmtMoney(g.bet), have: fmtMoney(have) }), deadwatch]
  const need = autoSpinNeeds(s)
  if (g.auto && owns(s, 'autoSpin') && have < need)
    return [fill(T.auto, { need: fmtMoney(need), have: fmtMoney(have) }), deadwatch]
  return null
}
