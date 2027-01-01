// The loop: owns the day's transitions (offline -> live -> summary -> the next day, or won) and event
// delivery. Everything else lives in a system (systems/<name>/index.ts).
import type { Action, GameEvent, GameState, System, SystemId } from './types'
import { TICK_SEC } from './types'
import { emit } from './util'
import { clockSystem, standsStill } from './systems/clock'
import { deskSystem, goesOnDesk } from './systems/desk'
import { sensesSystem } from './systems/senses'
import { audienceSystem } from './systems/audience'
import { moneySystem } from './systems/money'
import { chatSystem } from './systems/chat'
import { gachaSystem } from './systems/gacha'
import { deadwatchSystem } from './systems/deadwatch'
import { goesOnMail, inboxSystem } from './systems/inbox'
import { guestsSystem } from './systems/guests'
import { buildSystem, goesOnBuilt } from './systems/build'
import { agentsSystem, restsNow } from './systems/agents'
import { introSystem } from './systems/intro'
import { happeningSystem } from './systems/happening'
import { lightsSystem } from './systems/lights'
import { stuffSystem } from './systems/stuff'
import { openShop, shopSystem } from './systems/shop'
import type { EndReason } from './systems/clock/types'

/** Saves also check the state's shape, so a field change needs no bump; a change of meaning does. */
export const SAVE_VERSION = 3 // 3: the ladder with the mouse on it (sim/oldSaves.ts brings a 2 along)

// Order matters. The clock first: it keeps time and decides how a stream's end leaves the run. The desk before the
// audience, which reads what is on air; the senses before the audience, which reads the mouth and face; the audience
// before money, which earns from this tick's viewers and interest. Chat after the senses (it matches the words just
// heard) and before the audience (the share of asks answered is part of this tick's S). Gacha Gamblor and Deadwatch
// before the audience, which reads their play. The build before the agents, whose first prompt reads it; both before
// the audience, which reads the build's progress and their moments. Gacha, the agents and the inbox before money, whose
// day closes after the last balls bank and the midnight deals pay, and which folds this tick's token bill into its rates.
export const SYSTEMS: System[] = [
  clockSystem,
  deskSystem,
  sensesSystem,
  chatSystem,
  gachaSystem,
  deadwatchSystem,
  buildSystem,
  agentsSystem,
  audienceSystem,
  inboxSystem,
  moneySystem,
  guestsSystem,
  happeningSystem, // after the guests, whose days it leaves alone, and after chat, into which it writes
  lightsSystem, // after the senses and the games, whose moments turn them on
  stuffSystem, // it waits until nobody else wants him
  shopSystem, // after all he can do: people write about it
  introSystem, // last: it watches what the others did
]

/** `before`: the run he has just played. The letters begin with those he does not know yet. (Chat has said nearly all it knows in one run.) */
export function createGame(seed: number, before?: GameState): GameState {
  const s = { version: SAVE_VERSION, seed, rng: seed | 0, nextId: 1, pending: [], outbox: [] } as unknown as GameState // the systems fill their slices next
  for (const sys of SYSTEMS) sys.init(s)
  if (before) {
    const came = Object.keys(before.inbox.sent)
    s.inbox.known = came.length > 0 ? came : (before.inbox.known ?? [])
  }
  for (const sys of SYSTEMS) sys.onDayStart?.(s)
  emit(s, { type: 'clock/offline', day: s.clock.day })
  flush(s)
  return s
}

/** Deliver raised events to every system, then hand them to the UI. */
function flush(s: GameState): void {
  let guard = 0
  while (s.pending.length > 0 && guard++ < 500) {
    const ev = s.pending.shift()!
    for (const sys of SYSTEMS) sys.onEvent?.(s, ev)
    s.outbox.push(ev)
  }
  if (s.outbox.length > 300) s.outbox.splice(0, s.outbox.length - 300)
}

/** While his game comes out nobody works, nothing arrives and nothing is asked: these alone go on. */
const IN_SHOW: ReadonlySet<SystemId> = new Set<SystemId>(['clock', 'desk', 'senses', 'chat', 'build', 'audience', 'money', 'lights'])

/** While midnight waits for his sentence or his ride he and chat go on, and what he has on the screen. */
const IN_WAIT: ReadonlySet<SystemId> = new Set<SystemId>(['clock', 'desk', 'senses', 'chat', 'gacha', 'deadwatch', 'build', 'happening', 'lights'])

/** One fixed tick of the live stream. Call with TICK_SEC; outside a live, unpaused stream it does nothing. */
export function step(s: GameState, dt: number = TICK_SEC): void {
  if (s.clock.phase !== 'live' || s.clock.paused) return
  const only = s.build.launch ? IN_SHOW : standsStill(s) ? IN_WAIT : null
  for (const sys of SYSTEMS) if (!only || only.has(sys.id)) sys.tick?.(s, dt)
  flush(s)
  // A system may have asked to end the stream during this tick (the clock ran out, chat left, the game shipped).
  if (s.clock.ending) endStream(s, s.clock.ending)
}

function goLive(s: GameState): void {
  const c = s.clock
  c.phase = 'live'
  c.sec = 0
  c.paused = false
  c.ending = null
  for (const sys of SYSTEMS) sys.onGoLive?.(s)
  emit(s, { type: 'clock/live', day: c.day })
}

function endStream(s: GameState, by: EndReason): void {
  const c = s.clock
  c.endedBy = by
  c.ending = null
  c.paused = false
  emit(s, { type: 'clock/end', day: c.day, by })
  for (const sys of SYSTEMS) sys.onDayEnd?.(s) // the clock's, first, sets the phase: summary or won
  flush(s)
}

function nextDay(s: GameState): void {
  const c = s.clock
  c.day += 1
  c.phase = 'offline'
  c.sec = 0
  for (const sys of SYSTEMS) sys.onDayStart?.(s)
  emit(s, { type: 'clock/offline', day: c.day })
}

/**
 * (user, 2026-12-31) "Anyhow, you can continue playing". From the card after Publish into the next day: the same channel, chat, fans, money and things, and
 * nothing left to build. The score was taken as he pressed.
 */
function goOn(s: GameState): void {
  openShop(s)
  goesOnBuilt(s)
  restsNow(s)
  goesOnDesk(s)
  goesOnMail(s)
  nextDay(s)
}

/** The day's transitions, which call every system. False for any other action. */
function handleCore(s: GameState, a: Action): boolean {
  switch (a.type) {
    case 'clock/goLive':
      if (s.clock.phase === 'offline') goLive(s)
      return true
    case 'clock/endStream':
      if (s.clock.phase === 'live') endStream(s, s.build.launch ? 'won' : 'quit')
      return true
    case 'clock/skipTutorial':
      if (s.clock.phase === 'offline' && s.clock.day === 1) nextDay(s)
      return true
    case 'clock/goOn':
      if (s.clock.phase === 'won') goOn(s)
      return true
    case 'clock/nextDay':
      if (s.clock.phase === 'summary') nextDay(s)
      return true
    default:
      return false
  }
}

/** What still counts while his game comes out: its two buttons, his face and his voice, and a pause. Nothing on the desk moves under the show. */
const countsInShow = (a: Action): boolean => a.type === 'build/press' || a.type === 'build/loaded' || a.type.startsWith('stream/') || a.type.startsWith('clock/')

/** Apply one player action. Unknown or currently illegal actions do nothing. */
export function dispatch(s: GameState, a: Action): void {
  if (s.build.launch && s.clock.phase === 'live' && !countsInShow(a)) return
  if (!handleCore(s, a)) for (const sys of SYSTEMS) if (sys.handle?.(s, a)) break
  flush(s)
}

/** The UI calls this after it has played sounds and juice for the events. */
export function drainOutbox(s: GameState): GameEvent[] {
  const out = s.outbox
  s.outbox = []
  return out
}
