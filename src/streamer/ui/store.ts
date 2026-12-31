// The one bridge between React and Streamer Mode's sim, as Civilatum's store is for its own. The sim mutates one
// GameState in place; React re-renders on a version counter. Components read with useGame() and change things only
// through act(). Nothing here imports Civilatum's store, so loading Streamer Mode never boots Civilatum.
import { useSyncExternalStore } from 'react'
import { OLD_RUN_TEXT } from '../content/screens'
import { createGame, dispatch, drainOutbox, step } from '../sim/core'
import { fixtureState } from '../sim/fixtures'
import { begin } from '../sim/systems/happening'
import { TICK_SEC } from '../sim/types'
import type { SensesConfig } from '../sim/systems/senses/types'
import type { Action, GameEvent, GameState } from '../sim/types'
import { updatedLine } from './panes'
import { clearSave, elsewhere, lendDrive, persist, readSave, saveGame } from './save'
import { toast } from './toasts'
import { isDevSession, pickSeed, urlFixture, urlHappening } from './url'

let version = 0
const listeners = new Set<() => void>()
const eventListeners = new Set<(ev: GameEvent, s: GameState) => void>()

/** A stream the page came back to after a reload or a crash: where it stood, and the senses that were on. */
export interface Resumed {
  day: number
  sec: number
  senses: SensesConfig
  updated: boolean // from before the mouse: its points make another game now (panes.ts updatedLine)
}
let resumed: Resumed | null = null

/**
 * `?fixture=` opens a named state; otherwise the saved run carries on, or a new one starts. A stream comes back paused
 * at its second, so nothing runs before the player is back; the senses bridge closes its devices until they are
 * turned on again. A run whose game is another one now is told so: on the pause card, or as its next stream starts.
 */
function boot(): GameState {
  const fixture = urlFixture()
  if (fixture) {
    const s = fixtureState(fixture, pickSeed())
    const happens = urlHappening()
    if (happens) {
      s.chat.log = [] // one the fixture's own day may have had
      begin(s, happens)
    }
    return s
  }
  if (!isDevSession()) {
    const save = readSave()
    if (save.ok) {
      const s = save.state
      const updated = save.beforeMouse && s.build.tier > 0
      if (s.clock.phase === 'live') {
        dispatch(s, { type: 'clock/pause', paused: true })
        resumed = { day: s.clock.day, sec: s.clock.sec, senses: { ...s.senses.config }, updated }
        lendDrive(() => save.drive)
      } else if (updated) {
        const stop = onEvents((ev) => {
          if (ev.type !== 'clock/live') return
          stop()
          toast({ title: OLD_RUN_TEXT.title, detail: updatedLine(s), tone: 'wait' })
        })
      }
      return s
    }
    if (save.reason !== 'none') toast({ title: OLD_RUN_TEXT.lost, detail: OLD_RUN_TEXT.lostDetail, tone: 'bad' })
  }
  return createGame(pickSeed())
}
let state: GameState = boot()

/** The stream this page came back to, while it still waits at that second; null otherwise. */
export function resumedFrom(s: GameState = state): Resumed | null {
  const r = resumed
  return r && s.clock.phase === 'live' && s.clock.day === r.day && s.clock.sec === r.sec ? r : null
}

/** Hand this step's events to their listeners (sound, juice, toasts), save if it is time, and wake React. */
function publish(): void {
  const events = drainOutbox(state)
  persist(state, events)
  for (const ev of events) for (const l of eventListeners) l(ev, state)
  version++
  for (const l of listeners) l()
}

/** Re-render after the state was changed by hand (a script, a part page setting up its state). */
export const refresh = (): void => publish()

export function getState(): GameState {
  return state
}

export function act(action: Action): void {
  dispatch(state, action)
  publish()
}

/** A new run: the old save is forgotten, but for which letters came in it. */
export function newGame(seed = pickSeed()): void {
  clearSave()
  state = createGame(seed, state)
  publish()
}

/** Play `s` from here (a save, a fixture, a test's state). */
export function loadState(s: GameState): void {
  state = s
  publish()
}

/** Subscribe to sim events. Returns the unsubscribe. */
export function onEvents(cb: (ev: GameEvent, s: GameState) => void): () => void {
  eventListeners.add(cb)
  return () => void eventListeners.delete(cb)
}

/**
 * Run `cb` with the state after every publish (each action, each frame that stepped the stream, each load), events or
 * none: for what follows the state rather than an event. Returns the unsubscribe.
 */
export function onPublish(cb: (s: GameState) => void): () => void {
  const l = (): void => cb(state)
  listeners.add(l)
  return () => void listeners.delete(l)
}

/** The live game state. The object is mutated in place; this hook re-renders the caller on every publish. */
export function useGame(): GameState {
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
    () => version,
    () => version, // the same snapshot when rendered to a string, as the tests do
  )
  return state
}

// ---------- the frame ticker ----------

/** Real seconds banked toward the next tick. */
let acc = 0
let last = 0
let raf = 0
let users = 0

function frame(now: number): void {
  // A backgrounded tab does not fast-forward: one frame counts at most a quarter of a second.
  acc += Math.min(0.25, (now - last) / 1000)
  last = now
  let due = 0
  for (; acc >= TICK_SEC; acc -= TICK_SEC) due++
  for (let i = 0; i < due; i++) step(state, TICK_SEC)
  // Published even when nothing moved (before a stream, a pause), so a state changed from the console shows within a tick.
  if (due > 0) publish()
  raf = requestAnimationFrame(frame)
}

/** A hidden tab stops the frames, so the stream would freeze and snap back: pause it instead, and save it there. */
function onVisibility(): void {
  if (document.hidden) leaving()
  else comesBack()
}

/** Somebody looks at this page again. If the run was streamed on in another one meanwhile, this one begins anew with that. */
function comesBack(): void {
  if (!document.hidden && elsewhere()) location.reload()
}

/** The page is hidden or closed (a reload, a closed tab): the stream waits, saved at this second. */
function leaving(): void {
  pauseStream()
  saveGame(state)
}

/**
 * Step the sim in real time, ten fixed ticks a second, until every caller has stopped it. Returns the stop. Safe to
 * call more than once (React's StrictMode mounts twice): one loop runs.
 */
export function startTicker(): () => void {
  if (users++ === 0) {
    last = performance.now()
    acc = 0
    raf = requestAnimationFrame(frame)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', leaving)
    window.addEventListener('focus', comesBack)
  }
  let stopped = false
  return () => {
    if (stopped) return
    stopped = true
    if (--users === 0) {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', leaving)
      window.removeEventListener('focus', comesBack)
    }
  }
}

/** Pause a live stream the player cannot see or play (a hidden tab, a window too small to read). */
export function pauseStream(): void {
  if (state.clock.phase === 'live' && !state.clock.paused) act({ type: 'clock/pause', paused: true })
}

// For scripts and the console: scripts/fit-streamer.mjs drives the game through these. `refresh` re-renders after a
// script changed the state by hand; `toast` shows a private toast.
if (typeof window !== 'undefined') Object.assign(window, { streamer: { getState, act, refresh, toast } })
