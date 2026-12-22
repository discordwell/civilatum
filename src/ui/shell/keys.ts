// One global keyboard listener. The arrows are your body's (user, 2026-11-28: "You're like an actual avatar and you
// walk around your apartment"): Left and Right walk while held and stop when let go, Up uses the spot you stand at,
// Down takes the stairs down, and at the home laptop (or the work laptop's lock screen) Up and Down stand you up. At
// the unlocked work laptop Up and Down are its list's (user, 2026-11-30). Each view registers what the other keys do
// while it is the one in front of you. A key that can do nothing buzzes.
import { useEffect, useRef } from 'react'
import { atLockScreen } from '../../sim/systems/work'
import { visiting, yourDoorFrom } from '../../sim/systems/neighbors'
import { headingTo } from '../../sim/player'
import { canUse } from '../../sim/util'
import { isSeat } from '../../sim/world'
import type { GameState, SpotId, View } from '../../sim/types'
import { sfx } from '../audio'
import { act, getState, onEvents, onPublish, quicken } from '../store'
import { promptFor, promptKey } from '../world/places'

type Handler = (e: KeyboardEvent) => boolean | void
const handlers = new Map<View, Set<{ current: Handler }>>()

/** A key that counts as mashing the keyboard: a letter, space or punctuation, with no modifier held. */
export function isTypingKey(e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey) return false
  return e.key.length === 1 && !/[0-9]/.test(e.key)
}
/** 1..9 for a digit key, else 0. Digits choose options; they never type. */
export function digitOf(e: KeyboardEvent): number {
  return /^[1-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey ? Number(e.key) : 0
}

/** Register `ref.current` for keys while `view` is in front of the player. Returns the unregister. */
export function addViewKeys(view: View, ref: { current: Handler }): () => void {
  let set = handlers.get(view)
  if (!set) handlers.set(view, (set = new Set()))
  set.add(ref)
  return () => {
    set.delete(ref)
  }
}

/**
 * Handle keys while `view` is in front of the player and their hands are free.
 * Return true from the handler when the key was used (stops the default, e.g. Tab or Space scrolling).
 */
export function useViewKeys(view: View, handler: Handler): void {
  const ref = useRef(handler)
  ref.current = handler
  useEffect(() => addViewKeys(view, ref), [view])
}

/** How long after unlocking the work laptop's digit keys do nothing, so a fifth press cannot answer a ping unread. */
export const UNLOCK_HOLD_MS = 300
let unlockedAt = -Infinity

/**
 * On a call (sim job.call) the day stands still and its keys are the call's (ui/call/useCall). For this long after it
 * ends the keys that move a call along do nothing, so one press too many answers nobody and sends nothing.
 */
export const HANG_UP_HOLD_MS = 300
let hungUpAt = -Infinity
const callKey = (e: KeyboardEvent): boolean => e.key === ' ' || e.key === 'Enter' || e.key === 'Escape' || /^[0-9]$/.test(e.key)

onEvents((ev) => {
  if (ev.type === 'signIn' && ev.step === 'in') unlockedAt = performance.now()
  else if (ev.type === 'callStarted') letGo()
  else if (ev.type === 'callEnded') hungUpAt = performance.now()
})

/**
 * Go to `view` (player/look): a laptop's seat by the shortest route, or the room. The HUD's buttons and the laptops'
 * edge tabs. A press for somewhere other than where you are, or are on the way to, that the sim refuses (your hands
 * are busy) buzzes.
 */
export function lookAt(view: View): void {
  const s = getState()
  const p = s.player
  const bound = headingTo(s) ?? p.view
  const was = { view: p.view, busy: p.busy, goTo: p.goTo }
  act({ type: 'player/look', view })
  const now = getState().player
  if (view !== bound && now.view === was.view && now.busy === was.busy && now.goTo === was.goTo) sfx('deny')
  else setOff()
}

/**
 * A walk or a trip just started (or turned): you move at the sim's next tick, which typing the words can be 0.17 s
 * away, so the store takes it now (store quicken). Pressed with nowhere to go, nothing.
 */
function setOff(): void {
  const p = getState().player
  if (p.walk !== 0 || p.goTo !== null) quicken()
}

/**
 * Someone knocking at your door and you on no visit at theirs: walk to your door, from the side you are on, and open
 * it (player/goTo uses the door, and Up at your door opens it to them). False when nobody is waiting there.
 */
export function answerTheDoor(): boolean {
  const s = getState()
  const k = s.neighbors.knock
  if (!k || k.open || visiting(s)) return false
  sfx('click')
  act({ type: 'player/goTo', spot: yourDoorFrom(s) })
  setOff()
  return true
}

/**
 * What Esc shuts before it pauses: a panel open over the world (the fridge, the phone, the bed, a shop's counter).
 * One Esc closes it and the day runs on; the next pauses.
 */
const escapes = new Set<{ current: () => void }>()
export function addEscape(ref: { current: () => void }): () => void {
  escapes.add(ref)
  return () => {
    escapes.delete(ref)
  }
}
/** While `open`, Esc calls `close` instead of pausing the day. */
export function useEscape(open: boolean, close: () => void): void {
  const ref = useRef(close)
  ref.current = close
  useEffect(() => (open ? addEscape(ref) : undefined), [open])
}

/** Pause or resume the day, with the sound of a panel opening or closing. Pausing lets go of the arrows. */
export function setPaused(paused: boolean): void {
  sfx(paused ? 'open' : 'close')
  if (paused) letGo()
  act({ type: 'clock/pause', paused })
}

// ---------- the arrows ----------

type Dir = -1 | 1
/** The walking arrows held down, the last pressed last: letting go of one walks on toward the other. */
const held: Dir[] = []
const DIR: Record<string, Dir> = { ArrowLeft: -1, ArrowRight: 1 }

/**
 * A tap let go before the sim took a step: the stop waits for that one step (the sim moves at its ticks, 10 a
 * second), so a quick tap still moves you. `state` is the game it was in, `at` the clock it was pressed at.
 */
let tapStop: { state: GameState; at: number } | null = null
/** The last arrow pressed, and when, in the same terms. */
let pressedAt: { state: GameState; at: number; dir: Dir } | null = null

/** A held arrow: walk that way (player/walk). A laptop you face into is already where you are, so that is quiet. */
function press(dir: Dir): void {
  if (!held.includes(dir)) held.push(dir)
  tapStop = null
  const s = getState()
  const intoSeat = (s.player.view === 'work' && dir === -1) || (s.player.view === 'home' && dir === 1)
  act({ type: 'player/walk', dir })
  pressedAt = { state: s, at: s.clock.elapsedSec, dir }
  if (getState().player.walk !== dir && !intoSeat) sfx('deny')
  else setOff()
}

function release(dir: Dir): void {
  const i = held.indexOf(dir)
  if (i < 0) return
  held.splice(i, 1)
  const next = held.at(-1) ?? 0
  const s = getState()
  if (next === 0 && s.player.walk === dir && pressedAt?.dir === dir && pressedAt.state === s && pressedAt.at === s.clock.elapsedSec) {
    tapStop = pressedAt
    return
  }
  act({ type: 'player/walk', dir: next })
}

/** Let go of every arrow: the window lost focus, or the day paused. */
export function letGo(): void {
  held.length = 0
  tapStop = null
  if (getState().player.walk !== 0) act({ type: 'player/walk', dir: 0 })
}

/**
 * After each frame the sim publishes: stop a tap once it has taken its step, and walk on with an arrow still held
 * when your hands come free (eating, a favour: the press buzzed then, and a held key does not press again).
 */
let busyIn: { state: GameState; busy: boolean } | null = null
function afterFrame(): void {
  const s = getState()
  const p = s.player
  const wasBusy = busyIn?.state === s && busyIn.busy
  busyIn = { state: s, busy: p.busy !== null }
  if (tapStop && (tapStop.state !== s || s.clock.elapsedSec > tapStop.at)) {
    const stale = tapStop.state !== s
    tapStop = null
    if (!stale) act({ type: 'player/walk', dir: held.at(-1) ?? 0 })
    return
  }
  const dir = held.at(-1)
  if (wasBusy && !p.busy && dir !== undefined && p.walk === 0 && p.goTo === null && !isSeat(p.view) && s.clock.phase === 'day' && !s.clock.paused) {
    act({ type: 'player/walk', dir })
  }
}
onPublish(afterFrame)

/** Stop where you are: an arrow cancels a trip under way (a click's goTo) without starting a walk. */
function stop(): void {
  act({ type: 'player/walk', dir: 1 })
  act({ type: 'player/walk', dir: 0 })
}

/** Up: at a laptop it stands you up; on a trip it stops you; at a spot it uses it; with someone knocking, to your door. */
function up(): void {
  const s = getState()
  if (isSeat(s.player.view)) return lookAt('room')
  if (s.player.goTo) return stop()
  if (promptKey(s, 'ArrowUp')) return act({ type: 'player/use' })
  if (answerTheDoor()) return
  sfx('deny')
}

/** A click on a spot of the world (or a level of the HUD's cutaway): walk there by the shortest route and use it. */
export function walkTo(spot: SpotId, use = true): void {
  sfx('click')
  act({ type: 'player/goTo', spot, ...(use ? {} : { use: false }) })
  setOff()
}

/** T, standing at a shop whose keeper is a regular: talk to him (the bodega: Up is the shop's, T is Gus's). */
function talk(): boolean {
  const s = getState()
  const who = promptKey(s, 't') ? promptFor(s)?.spot.who : null
  if (!who) return false
  sfx('click')
  act({ type: 'neighbors/knock', neighborId: who })
  return true
}

/** Down: at a laptop it stands you up; on a trip it stops you; at the stairs it takes them down. */
function down(): void {
  const s = getState()
  if (isSeat(s.player.view)) return lookAt('room')
  if (s.player.goTo) return stop()
  if (promptKey(s, 'ArrowDown')) return act({ type: 'player/use', way: -1 })
  sfx('deny')
}

/** The window's keydown listener (installKeys). */
export function onKeyDown(e: KeyboardEvent): void {
  const s = getState()
  if (s.clock.phase !== 'day') return // screens outside the day handle their own keys
  if (s.job.call) {
    // So does a call. A Tab meant for the next pane, as the call comes in, would walk the focus onto a button of the bar,
    // which then takes every Space and Enter meant for the call.
    if (e.key === 'Tab') e.preventDefault()
    return
  }
  if (callKey(e) && performance.now() - hungUpAt < HANG_UP_HOLD_MS) {
    e.preventDefault()
    return
  }
  if (e.key === 'Escape') {
    const open = [...escapes].pop()
    if (open && !s.clock.paused) open.current()
    else setPaused(!s.clock.paused)
    e.preventDefault()
    return
  }
  if (s.clock.paused) return
  // Standing, Tab has nothing to do: it would only walk the focus into the HUD, where Enter or Space then presses a
  // button and sends you off somewhere. At a laptop it is that laptop's key.
  if (e.key === 'Tab' && !isSeat(s.player.view)) {
    e.preventDefault()
    return
  }
  // (user, 2026-11-30) "I should be able to organize my work": sat at the unlocked work laptop, Up and Down move
  // through the inbox or Slacker's conversations (held, they keep moving). Left and Right still walk you away.
  if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && canUse(s, 'work')) {
    e.preventDefault()
    for (const h of handlers.get('work') ?? []) if (h.current(e)) return
    if (!e.repeat) sfx('deny')
    return
  }
  const dir = DIR[e.key]
  if (dir !== undefined || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault()
    if (e.repeat) return
    if (dir !== undefined) press(dir)
    else if (e.key === 'ArrowUp') up()
    else down()
    return
  }
  if ((e.key === 't' || e.key === 'T') && !e.ctrlKey && !e.metaKey && !e.altKey && talk()) {
    e.preventDefault()
    return
  }
  // Your hands on the view, or on the keys of the work laptop's lock screen (its digits type the code).
  if (!canUse(s, s.player.view) && !atLockScreen(s)) return
  // Just unlocked: a digit typed past the code's last reaches nothing on the work laptop.
  if (s.player.view === 'work' && /^[0-9]$/.test(e.key) && performance.now() - unlockedAt < UNLOCK_HOLD_MS) {
    e.preventDefault()
    return
  }
  for (const h of handlers.get(s.player.view) ?? []) {
    if (h.current(e)) {
      e.preventDefault()
      return
    }
  }
}

/** The window's keyup listener: letting go of a walking arrow stops you, or turns you to the one still held. */
export function onKeyUp(e: KeyboardEvent): void {
  const dir = DIR[e.key]
  if (dir === undefined) return
  release(dir)
}

let installed = false
/** Call once at startup. */
export function installKeys(): void {
  if (installed || typeof window === 'undefined') return
  installed = true
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', letGo)
  // A hidden tab pauses the day (store.ts) and may never see the keyup.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) letGo()
  })
}
