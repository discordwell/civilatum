// The one bridge between React and the sim. The sim mutates one GameState in place; React re-renders on a
// version counter. Components call useGame() to read and act() to dispatch.
import { useEffect, useSyncExternalStore } from 'react'
import { createGame, dispatch, drainOutbox, step } from '../sim/core'
import { fixtureState } from '../sim/fixtures'
import type { FixtureName } from '../sim/fixtures'
import { TICK_SEC } from '../sim/types'
import type { Action, GameEvent, GameState, Realism } from '../sim/types'
import { isInputMode } from './typing/model'
import type { InputMode } from './typing/model'
import { timeScaleOf } from './typing/pace'
import { resetHands } from './typing/hands'
import { advance, newTicks, rateOf, takeEarly } from './ticks'

let version = 0
const listeners = new Set<() => void>()
const eventListeners = new Set<(ev: GameEvent, s: GameState) => void>()

/** `?seed=<n>` pins the run's dice, for sharing a run or replaying one; without it every new game rolls its own. */
function pickSeed(q: URLSearchParams): number {
  return Number(q.get('seed')) || (Date.now() & 0x7fffffff)
}
function query(): URLSearchParams {
  return new URLSearchParams(typeof location === 'undefined' ? '' : location.search)
}

export const REALISMS: readonly Realism[] = ['vibes', 'standard', 'staff']
export const isRealism = (x: unknown): x is Realism => typeof x === 'string' && (REALISMS as readonly string[]).includes(x)

/** `?realism=vibes|standard|staff`: the mode a shared link asks for. Anything else is no ask. */
export function urlRealism(q = query()): Realism | null {
  const r = q.get('realism')
  return isRealism(r) ? r : null
}

/** `?input=mash|type`: the input mode a shared link asks for. Anything else is no ask. */
export function urlInput(q = query()): InputMode | null {
  const m = q.get('input')
  return isInputMode(m) ? m : null
}

/**
 * A `?fixture=` or `?only=` page is a hand-built state for building UI, not the visitor's run: it must never
 * write or clear their save, best scores or preferences.
 */
export function isDevSession(q = query()): boolean {
  return q.has('fixture') || q.has('only')
}

// (user, 2026-11-30) "I'd like to try a system where you have to type the words instead of keyboard mashing--slow the
// game progression down proportionately." The run's input mode: the sim never knows it. It sets how fast the frame
// loop steps the sim (timeScale) and what a letter does on the laptops. A save keeps it beside the state.
let input: InputMode = 'mash'
/** When the frame loop steps the sim next (ticks.ts). */
let ticks = newTicks()

function boot(): GameState {
  const q = query()
  input = urlInput(q) ?? 'mash'
  const seed = pickSeed(q)
  // ?fixture=<name> opens a hand-built state with every panel populated, for building and screenshotting UI.
  const fixture = q.get('fixture')
  if (fixture) return fixtureState(fixture as FixtureName, seed)
  return createGame(seed, urlRealism(q) ?? 'standard')
}
let state: GameState = boot()

function publish(): void {
  const events = drainOutbox(state)
  for (const ev of events) for (const l of eventListeners) l(ev, state)
  version++
  for (const l of listeners) l()
}

export function getState(): GameState {
  return state
}
/** The run's input mode: mash (any letter types a few characters) or type (the words, one key a character). */
export function inputMode(): InputMode {
  return input
}
/** Sim seconds per real second: 1 mashing; typing the words, slower in proportion (typing/pace.ts). */
export function timeScale(): number {
  return timeScaleOf(input)
}
/** Sim seconds per real second right now: timeScale, a little less while the sim repays a tick it took early. */
export function simRate(): number {
  return rateOf(ticks, timeScale())
}
/**
 * You just set off (a walk, a trip): take the sim's next tick now if it is further off than a mashing tick (typing the
 * words, up to 0.9 s), so you move on the press. The ticks after it repay the time (ticks.ts): the clock keeps its pace.
 */
export function quicken(): void {
  if (holds > 0 || state.clock.phase !== 'day' || state.clock.paused || !takeEarly(ticks, timeScale())) return
  step(state, TICK_SEC)
  publish()
}
export function act(action: Action): void {
  dispatch(state, action)
  publish()
}
export function newGame(realism: Realism, seed = pickSeed(query()), mode: InputMode = 'mash'): void {
  state = createGame(seed, realism)
  input = mode
  ticks = newTicks()
  resetHands()
  publish()
}
/** Play `s`, in `mode` (a save's own; the console keeps the mode the run is in). */
export function loadState(s: GameState, mode: InputMode = input): void {
  state = s
  input = mode
  ticks = newTicks()
  resetHands()
  publish()
}
/** Subscribe to sim events (sound, screen shake, popups). Returns the unsubscribe. */
export function onEvents(cb: (ev: GameEvent, s: GameState) => void): () => void {
  eventListeners.add(cb)
  return () => eventListeners.delete(cb)
}
/** Subscribe to every publish: an action, a tick, a loaded state. Returns the unsubscribe. */
export function onPublish(cb: () => void): () => void {
  listeners.add(cb)
  return () => listeners.delete(cb)
}
/** The live game state. The object is mutated in place; this hook re-renders the caller every sim frame. */
export function useGame(): GameState {
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => version,
    () => version, // the same snapshot when rendered to a string, as the tests do
  )
  return state
}

/** The day stands still while anything that uses this is on screen: a window to read, not to race. */
let holds = 0
export function useHoldDay(): void {
  useEffect(() => {
    holds++
    return () => void holds--
  }, [])
}

let last = 0
function frame(now: number): void {
  const dt = Math.min(0.25, (now - last) / 1000) // a backgrounded tab does not fast-forward
  last = now
  // The sim always steps TICK_SEC; type mode takes fewer steps a second (ticks.ts).
  const due = holds > 0 ? 0 : advance(ticks, dt, timeScale())
  for (let i = 0; i < due; i++) step(state, TICK_SEC)
  if (due > 0) publish()
  requestAnimationFrame(frame)
}
export function startTicker(): void {
  if (last !== 0) return
  last = performance.now()
  requestAnimationFrame(frame)
  // A hidden tab stops the frames, so the day would freeze and then snap back to life on return.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseDay()
  })
}

/**
 * Pause a running day the player cannot see or play (a hidden tab, a window too small for the game). They come
 * back to the pause screen and resume when ready.
 */
export function pauseDay(): void {
  if (state.clock.phase === 'day' && !state.clock.paused) act({ type: 'clock/pause', paused: true })
}

// Handy in the console and for end-to-end tests.
if (typeof window !== 'undefined') {
  Object.assign(window, { civ: { getState, act, newGame, loadState, inputMode, timeScale, simRate } })
}
