// What he buys and wears (types.ts). A trial comes by itself when nothing else wants him, one at a time, does its thing, and is
// kept with one press.
import { GOODS, STUFF_IDS } from '../../../content/stuff'
import type { GameState, System } from '../../types'
import { emit } from '../../util'
import { bump } from '../audience'
import { breather } from '../build/arrival'
import { echo } from '../chat'
import { CLOCK } from '../clock/tuning'
import { handsFull } from '../senses'
import { canAfford, charge } from '../money'
import { birdHears, freshBird, tickBird } from './bird'
import { STUFF } from './tuning'
import type { StuffId, StuffState } from './types'

export { STUFF }

const fresh = (old?: StuffState): StuffState => ({
  owned: old?.owned ?? [],
  trial: null,
  going: null,
  offered: old?.offered ?? {},
  today: 0,
  next: STUFF.firstSec,
  acts: {},
  bird: freshBird(),
})

/** What is on him now: what he owns, what he tries, and what is just leaving. */
export function worn(s: GameState): StuffId[] {
  const { owned, trial, going } = s.stuff
  return [...owned.map((x) => x.id), ...(trial ? [trial.id] : []), ...(going ? [going.id] : [])]
}

export const owns = (s: GameState, id: StuffId): boolean => s.stuff.owned.some((x) => x.id === id)
const onHim = (s: GameState, id: StuffId): boolean => owns(s, id) || s.stuff.trial?.id === id

/** Next on trial: what he has not had on yet, in its order, and then again what he let go, the longest ago first. */
function nextUp(s: GameState): StuffId | null {
  const { offered } = s.stuff
  const left = STUFF_IDS.filter((id) => !owns(s, id) && MADE.has(id))
  return left.reduce<StuffId | null>((a, b) => (a === null || (offered[b] ?? 0) < (offered[a] ?? 0) ? b : a), null)
}
/** What is finished so far. */
const MADE: ReadonlySet<StuffId> = new Set<StuffId>(['parrot'])

function comes(s: GameState, id: StuffId): void {
  const st = s.stuff
  st.trial = { id, sec: 0 }
  st.offered[id] = (st.offered[id] ?? 0) + 1
  st.today++
  st.acts[id] = { kind: 'came', at: s.clock.sec, power: 0 }
  // It shows at once what it is for: by day 3 he has said something the bird can say.
  if (id === 'parrot') st.bird = { ...freshBird(), echoAt: s.clock.sec + 3.2 }
  echo(s, GOODS[id].came, 5, { delay: [0.8, 4] })
  emit(s, { type: 'stuff/came', id })
}

function goes(s: GameState, id: StuffId): void {
  const st = s.stuff
  st.trial = null
  st.going = { id, until: s.clock.sec + STUFF.goesSec }
  st.next = s.clock.sec + STUFF.gapSec
  st.acts[id] = { kind: 'left', at: s.clock.sec, power: 0 }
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
  if (!st.acts[id]) st.acts[id] = { kind: 'smug', at: s.clock.sec, power: 1 }
  bump(s, 3)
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
  },
  tick(s, dt) {
    const st = s.stuff
    const now = s.clock.sec
    if (st.going && now >= st.going.until) {
      delete st.acts[st.going.id]
      st.going = null
    }
    if (st.trial) {
      if (!handsFull(s) && !s.lights.on) st.trial.sec += dt
      if (st.trial.sec >= STUFF.trialSec) goes(s, st.trial.id)
    } else if (
      s.clock.day >= STUFF.firstDay &&
      now >= st.next &&
      now < CLOCK.liveSec - STUFF.lastSec &&
      st.today < STUFF.perDay &&
      !st.going &&
      !s.guests.visit &&
      s.senses.expr !== 'away' &&
      breather(s)
    ) {
      const id = nextUp(s)
      if (id) comes(s, id)
    }
    if (onHim(s, 'parrot')) tickBird(s)
  },
  handle(s, a) {
    if (a.type !== 'stuff/buy') return false
    buy(s)
    return true
  },
  onEvent(s, ev) {
    if (s.clock.phase === 'live' && onHim(s, 'parrot')) birdHears(s, ev)
  },
  onDayEnd(s) {
    s.stuff.trial = null
    s.stuff.going = null
    s.stuff.acts = {}
  },
}
