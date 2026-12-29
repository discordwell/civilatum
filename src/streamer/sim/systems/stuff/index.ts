// What he buys and wears (types.ts). A trial comes by itself when nothing else wants him, one at a time, does its thing, and is
// kept with one press.
import { GOODS, HORSE_GAP_SEC, STUFF_CHAT, STUFF_IDS } from '../../../content/stuff'
import type { GameState, System } from '../../types'
import { emit } from '../../util'
import { bump } from '../audience'
import { readyShown } from '../build'
import { breather, calm } from '../build/arrival'
import { echo } from '../chat'
import { CLOCK } from '../clock/tuning'
import { handsFull } from '../senses'
import { canAfford, charge } from '../money'
import { does } from './acts'
import { freshBird } from './bird'
import { RULES } from './things'
import { ACT_SEC, STUFF } from './tuning'
import type { StuffId, StuffState } from './types'

export { STUFF }
export { coveredFor } from './things'

const fresh = (old?: StuffState): StuffState => ({
  owned: old?.owned ?? [],
  trial: null,
  going: null,
  cameAt: 0,
  offered: old?.offered ?? {},
  tried: [],
  next: STUFF.firstSec,
  acts: {},
  rest: {},
  shown: false,
  again: null,
  bird: freshBird(),
})

/** What is on him now: what he owns, what he tries, and what is just leaving. A horse is there as often as he has one. */
export function worn(s: GameState): StuffId[] {
  const { owned, trial, going } = s.stuff
  return [...owned.map((x) => x.id), ...(trial ? [trial.id] : []), ...(going ? [going.id] : [])]
}

export const owns = (s: GameState, id: StuffId): boolean => s.stuff.owned.some((x) => x.id === id)
/** All that does its thing: what he owns, and what he tries. */
const atWork = (s: GameState): Set<StuffId> => new Set([...s.stuff.owned.map((x) => x.id), ...(s.stuff.trial ? [s.stuff.trial.id] : [])])

/** Whoever has everything can have one more horse, for twice what the last one cost. */
const costs = (id: StuffId, before: number): number => GOODS[id].price * 2 ** before
export const priceOf = (s: GameState, id: StuffId): number => costs(id, s.stuff.owned.filter((x) => x.id === id).length)
/** What he bought in this run, and what he paid for it. */
export const bills = (s: GameState): { id: StuffId; day: number; price: number }[] =>
  s.stuff.owned.map((x, i, all) => ({ ...x, price: costs(x.id, all.slice(0, i).filter((y) => y.id === x.id).length) }))

/**
 * Next on trial, of what he has the money for or half of it: what he has never had on, in its order. The second of a day is one
 * he let go and can pay twice by now, the longest gone first; none comes twice a day. When he has them all, another horse.
 */
function nextUp(s: GameState): StuffId | null {
  const { offered, tried } = s.stuff
  const lacks = STUFF_IDS.filter((id) => !owns(s, id))
  const left = lacks.filter((id) => !tried.includes(id) && GOODS[id].price * STUFF.reach <= s.money.balance)
  if (lacks.length === 0) return s.stuff.owned.length < STUFF_IDS.length + STUFF.moreHorses && canAfford(s, priceOf(s, 'horse'), 'stuff') ? 'horse' : null
  const fresh = left.find((id) => !offered[id])
  const back = left.filter((id) => offered[id] && GOODS[id].price <= s.money.balance / 2)
  const again = back.length > 0 ? back.reduce((a, b) => (offered[b]! < offered[a]! ? b : a)) : left.find((id) => offered[id])
  return (tried.length % 2 === 1 ? (back.length > 0 ? again : fresh) : fresh) ?? again ?? null
}

/** How long an act lasts that ends by itself; the horses walk one behind the other. */
const actSec = (s: GameState, id: StuffId, kind: string): number =>
  (ACT_SEC[`${id} ${kind}`] ?? (kind === 'came' ? 0.9 : Infinity)) + (kind === 'walk' ? (worn(s).filter((x) => x === id).length - 1) * HORSE_GAP_SEC : 0)

function comes(s: GameState, id: StuffId): void {
  const st = s.stuff
  st.trial = { id, sec: 0 }
  st.cameAt = s.clock.sec
  st.offered[id] = (st.offered[id] ?? 0) + 1
  st.tried.push(id)
  st.shown = false
  does(s, id, 'came')
  echo(s, owns(s, id) ? STUFF_CHAT.herdCame : GOODS[id].came, 5, { delay: [0.8, 4] })
  emit(s, { type: 'stuff/came', id })
}

function goes(s: GameState, id: StuffId): void {
  const st = s.stuff
  st.trial = null
  st.going = { id, until: s.clock.sec + STUFF.goesSec }
  st.next = s.clock.sec + STUFF.gapSec
  does(s, id, 'left')
  echo(s, GOODS[id].gone, 4, { delay: [0.6, 3] })
  emit(s, { type: 'stuff/went', id })
}

function buy(s: GameState): void {
  const st = s.stuff
  if (!st.trial || s.clock.phase !== 'live' || s.clock.paused) return
  const { id } = st.trial
  const price = priceOf(s, id)
  const kept = owns(s, id) ? STUFF_CHAT.herdKept : GOODS[id].kept
  if (!canAfford(s, price, 'stuff')) return emit(s, { type: 'stuff/short', id, price })
  charge(s, price, 'stuff')
  st.owned.push({ id, day: s.clock.day })
  st.trial = null
  st.next = s.clock.sec + STUFF.gapSec
  if (id === 'parrot' && !st.acts.parrot) does(s, id, 'smug')
  bump(s, STUFF.keptWorth)
  echo(s, kept, 6, { delay: [0.3, 3] })
  emit(s, { type: 'stuff/bought', id, price })
}

export const stuffSystem: System = {
  id: 'stuff',
  init(s) {
    s.stuff = fresh()
  },
  onGoLive(s) {
    s.stuff = fresh(s.stuff)
    for (const id of atWork(s)) RULES[id].morning?.(s)
  },
  tick(s, dt) {
    const st = s.stuff
    const now = s.clock.sec
    if (st.going && now >= st.going.until) {
      delete st.acts[st.going.id]
      st.going = null
    }
    for (const id of STUFF_IDS) {
      const a = st.acts[id]
      if (a && now - a.at >= actSec(s, id, a.kind)) delete st.acts[id]
    }
    if (st.trial) {
      const { shows } = RULES[st.trial.id]
      if (!st.shown && shows && now - st.cameAt >= shows.after && !s.lights.on) {
        st.shown = true
        shows.how(s)
      }
      // What he cannot pay for is a joke, and over when it is over.
      const busy = handsFull(s) && canAfford(s, priceOf(s, st.trial.id), 'stuff')
      if (!s.lights.on && !s.happening.on) st.trial.sec += busy ? dt * STUFF.busyPace : dt
      if (st.trial.sec >= STUFF.trialSec) goes(s, st.trial.id)
    } else if (
      s.clock.day >= STUFF.firstDay &&
      now >= st.next &&
      now < CLOCK.liveSec - STUFF.lastSec &&
      st.tried.length < STUFF.perDay &&
      !st.going &&
      !s.guests.visit &&
      !readyShown(s) &&
      s.senses.expr !== 'away' &&
      (breather(s) || (now >= st.next + STUFF.waitsSec && calm(s)))
    ) {
      const id = nextUp(s)
      if (id) comes(s, id)
    }
    for (const id of atWork(s)) if (st.trial?.id !== id || st.shown) RULES[id].tick?.(s)
  },
  handle(s, a) {
    if (a.type !== 'stuff/buy') return false
    buy(s)
    return true
  },
  onEvent(s, ev) {
    if (s.clock.phase === 'live') for (const id of atWork(s)) RULES[id].hears?.(s, ev)
  },
  onDayEnd(s) {
    s.stuff.trial = null
    s.stuff.going = null
    s.stuff.acts = {}
  },
}
