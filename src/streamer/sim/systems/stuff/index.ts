// What he buys and wears (types.ts). A trial comes by itself when nothing else wants him, one at a time, does its thing, and is
// kept with one press.
import { GOODS, STUFF_IDS } from '../../../content/stuff'
import type { GameState, System } from '../../types'
import { emit } from '../../util'
import { bump } from '../audience'
import { readyShown } from '../build'
import { breather } from '../build/arrival'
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
  offered: old?.offered ?? {},
  today: 0,
  next: STUFF.firstSec,
  acts: {},
  rest: {},
  shown: false,
  again: null,
  bird: freshBird(),
})

/** What is on him now: what he owns, what he tries, and what is just leaving. */
export function worn(s: GameState): StuffId[] {
  const { owned, trial, going } = s.stuff
  return [...owned.map((x) => x.id), ...(trial ? [trial.id] : []), ...(going ? [going.id] : [])]
}

export const owns = (s: GameState, id: StuffId): boolean => s.stuff.owned.some((x) => x.id === id)
/** All that does its thing: what he owns, and what he tries. */
const atWork = (s: GameState): StuffId[] => [...s.stuff.owned.map((x) => x.id), ...(s.stuff.trial ? [s.stuff.trial.id] : [])]

/**
 * Next on trial: what he has never had on, in its order. The second of a day is one he let go and has the money for by now,
 * the longest gone first.
 */
function nextUp(s: GameState): StuffId | null {
  const { offered, today } = s.stuff
  const left = STUFF_IDS.filter((id) => !owns(s, id))
  const fresh = left.find((id) => !offered[id])
  const back = left.filter((id) => offered[id] && GOODS[id].price <= s.money.balance / 2)
  const again = back.length > 0 ? back.reduce((a, b) => (offered[b]! < offered[a]! ? b : a)) : left.find((id) => offered[id])
  return (today % 2 === 1 ? (back.length > 0 ? again : fresh) : fresh) ?? again ?? null
}

function comes(s: GameState, id: StuffId): void {
  const st = s.stuff
  st.trial = { id, sec: 0 }
  st.offered[id] = (st.offered[id] ?? 0) + 1
  st.today++
  st.shown = false
  does(s, id, 'came')
  echo(s, GOODS[id].came, 5, { delay: [0.8, 4] })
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
  const { price, kept } = GOODS[id]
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
      if (a && now - a.at >= (ACT_SEC[`${id} ${a.kind}`] ?? (a.kind === 'came' ? 0.9 : Infinity))) delete st.acts[id]
    }
    if (st.trial) {
      const { shows } = RULES[st.trial.id]
      if (!st.shown && shows && st.trial.sec >= shows.after) {
        st.shown = true
        shows.how(s)
      }
      if (!handsFull(s) && !s.lights.on) st.trial.sec += dt
      if (st.trial.sec >= STUFF.trialSec) goes(s, st.trial.id)
    } else if (
      s.clock.day >= STUFF.firstDay &&
      now >= st.next &&
      now < CLOCK.liveSec - STUFF.lastSec &&
      st.today < STUFF.perDay &&
      !st.going &&
      !s.guests.visit &&
      !readyShown(s) &&
      s.senses.expr !== 'away' &&
      breather(s)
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
