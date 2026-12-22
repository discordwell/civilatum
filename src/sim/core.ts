// The game loop: owns the clock, the day cycle and event delivery, and moves the player's body (player.ts) across
// the map (world.ts) each tick. Everything else lives in a system (systems/<name>/index.ts).
import { BASE_BEDTIME_MIN, DAY_START_MIN, SIM_MIN_PER_SEC, WORK_END_MIN } from './types'
import type { Action, DaySummary, GameEvent, GameState, Realism, System } from './types'
import { emit, fmtClock, tickToasts, toast } from './util'
import { atTheDesk, goToBed, handleMove, notAtBed, stopMoving, tickPlayer } from './player'
import { SEAT_SPOT, spot, whereOf, within } from './world'
import { TIERS } from '../content/tiers'
import { upgradesSystem, BASE_MODS } from './systems/upgrades'
import { economySystem } from './systems/economy'
import { computeSystem } from './systems/compute'
import { projectSystem } from './systems/project'
import { agentsSystem } from './systems/agents'
import { callIn, hrCall, jobSystem } from './systems/job'
import { workSystem } from './systems/work'
import { incidentSystem } from './systems/incident'
import { neighborsSystem } from './systems/neighbors'
import { feedSystem } from './systems/feed'

export const SAVE_VERSION = 5 // saves also carry a hash of the state's shape (ui/screens/save.ts), so a field change needs no bump

// Order matters: upgrades first so mods are fresh, then the things agents feed. Day end runs in this order too:
// the job grades from today's counts, which work and incident settle as items finish (none are left to settle at
// bedtime), and economy counts a broke night on 'dayEnd', after every system's income and bills have landed.
export const SYSTEMS: System[] = [
  upgradesSystem,
  economySystem,
  computeSystem,
  projectSystem,
  agentsSystem,
  jobSystem,
  workSystem,
  incidentSystem,
  neighborsSystem,
  feedSystem,
]

export function bedtimeFor(s: GameState): number {
  const tier = TIERS[Math.min(s.project.tier, TIERS.length - 1)]!
  return BASE_BEDTIME_MIN + tier.bedtimeBonusMin + s.mods.bedtimeBonusMin
}

export function createGame(seed: number, realism: Realism = 'standard'): GameState {
  const s = {
    version: SAVE_VERSION,
    seed,
    rng: seed | 0,
    realism,
    clock: { day: 1, minute: DAY_START_MIN, bedtime: BASE_BEDTIME_MIN, phase: 'brief', paused: false, elapsedSec: 0 },
    player: { view: 'work', x: 0, walk: 0, goTo: null, busy: null, homeTab: 'agents', focusAgentId: null },
    mods: { ...BASE_MODS },
    toasts: [],
    nextId: 1,
    summary: null,
    ending: null,
    pending: [],
    outbox: [],
    stats: { prompts: 0, decisionsRight: 0, decisionsWrong: 0, emailsDone: 0, nodesContained: 0, offRails: 0 },
  } as unknown as GameState // the systems fill their slices next
  atTheDesk(s)
  for (const sys of SYSTEMS) sys.init(s)
  for (const sys of SYSTEMS) sys.onDayStart?.(s)
  s.clock.bedtime = bedtimeFor(s)
  flush(s)
  return s
}

/** Deliver raised events to every system, then hand them to the UI. */
function flush(s: GameState): void {
  let guard = 0
  while (s.pending.length > 0 && guard++ < 500) {
    const ev = s.pending.shift()!
    onCoreEvent(s, ev)
    for (const sys of SYSTEMS) sys.onEvent?.(s, ev)
    s.outbox.push(ev)
  }
  if (s.outbox.length > 300) s.outbox.splice(0, s.outbox.length - 300)
}

function onCoreEvent(s: GameState, ev: GameEvent): void {
  if (ev.type === 'tierUp' || ev.type === 'upgradeDone') {
    // Inspiration lands the moment the tier does: tonight gets longer.
    s.clock.bedtime = Math.max(s.clock.bedtime, bedtimeFor(s))
  }
  if (ev.type === 'callStarted') s.player.walk = 0 // you stop to listen; a trip under way goes on after
}

/** One fixed tick. Call with TICK_SEC. On a call the day stands still. */
export function step(s: GameState, dt: number): void {
  if (s.clock.phase !== 'day' || s.clock.paused || s.job.call) return
  const before = s.clock.minute
  s.clock.minute += dt * SIM_MIN_PER_SEC
  s.clock.elapsedSec += dt

  const inBed = tickPlayer(s, dt, (a) => handleSystems(s, a))
  tickToasts(s, dt)

  for (const sys of SYSTEMS) sys.tick?.(s, dt)
  if (before < WORK_END_MIN && s.clock.minute >= WORK_END_MIN) emit(s, { type: 'workHoursEnd' })
  flush(s)
  // A system may have ended the run during this tick. Bedtime ends the day, and so does getting into bed (clock/sleep
  // walked you there): after the tick, so every system has had it.
  if (s.clock.phase === 'day' && (s.clock.minute >= s.clock.bedtime || inBed)) endDay(s)
}

function endDay(s: GameState): void {
  const summary: DaySummary = { day: s.clock.day, grade: '-', money: [], notes: [], headlines: [], progressGained: 0, tier: s.project.tier }
  s.summary = summary
  s.clock.phase = 'summary'
  stopMoving(s) // bedtime ends the day wherever you are
  for (const sys of SYSTEMS) sys.onDayEnd?.(s, summary)
  emit(s, { type: 'dayEnd', day: s.clock.day })
  flush(s)
}

function nextDay(s: GameState): void {
  s.clock.day += 1
  s.clock.minute = DAY_START_MIN
  s.clock.elapsedSec = 0
  s.clock.phase = 'brief'
  atTheDesk(s)
  s.summary = null
  s.toasts = [] // last night's notices, still waiting on a laptop you never looked at again, are old news
  for (const sys of SYSTEMS) sys.onDayStart?.(s)
  s.clock.bedtime = bedtimeFor(s)
  flush(s)
}

/** Sleeping is at the bed: sitting at the home laptop on it, or standing beside it. */
function atBed(s: GameState): boolean {
  const p = s.player
  return p.view === 'home' || (p.view === 'room' && within(whereOf(p), spot(SEAT_SPOT.home)))
}

const sideOf = (v: GameState['player']['view']): 'work' | 'home' | 'room' => (v === 'work' || v === 'home' ? v : 'room')

function handleCore(s: GameState, a: Action): boolean {
  switch (a.type) {
    // With HR waiting, or her second meeting at nine, the day starts on her call, whichever of the two you press.
    case 'clock/startDay':
    case 'job/joinCall':
      if (s.clock.phase !== 'brief') return a.type === 'clock/startDay'
      if (a.type === 'job/joinCall' && !hrCall(s)) return true
      s.clock.phase = 'day'
      emit(s, { type: 'dayStart', day: s.clock.day })
      callIn(s)
      return true
    case 'clock/sleep':
      if (s.clock.phase !== 'day') return true
      // You cannot go to bed during work hours.
      if (s.clock.minute < WORK_END_MIN) {
        toast(s, `It is ${fmtClock(s.clock.minute)}. You are on the clock until 5:00 PM, and the bed is not a dedicated workspace.`, 'info', sideOf(s.player.view))
        return true
      }
      // Away from the bed it walks you there, and the day ends when you arrive (step).
      if (!atBed(s)) {
        if (!goToBed(s)) notAtBed(s)
        return true
      }
      endDay(s)
      return true
    case 'clock/nextDay':
      if (s.clock.phase === 'summary') nextDay(s)
      return true
    case 'clock/pause':
      s.clock.paused = a.paused
      return true
    case 'player/homeTab':
      s.player.homeTab = a.tab
      return true
    case 'player/focusAgent':
      s.player.focusAgentId = a.agentId
      return true
    default:
      return false
  }
}

/** Hand an action to the system that owns it. */
function handleSystems(s: GameState, a: Action): void {
  for (const sys of SYSTEMS) if (sys.handle?.(s, a)) break
}

/** Apply one player action. Unknown or currently-illegal actions do nothing. On a call you can only hang up. */
export function dispatch(s: GameState, a: Action): void {
  if (s.job.call && a.type !== 'job/endCall') return
  if (!handleCore(s, a) && !handleMove(s, a, (b) => handleSystems(s, b))) handleSystems(s, a)
  flush(s)
}

/** The UI calls this after it has played sounds and juice for the events. */
export function drainOutbox(s: GameState): GameEvent[] {
  const out = s.outbox
  s.outbox = []
  return out
}
