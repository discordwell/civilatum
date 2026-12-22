import { DAY_START_MIN, WORK_END_MIN } from './types'
import type { Busy, Ending, GameEvent, GameState, Place, SpotId, Toast, View } from './types'
import { findSpot, isSeat, within, whereOf } from './world'

export const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x)

/** Raise an event. Systems get it at the end of this tick; the UI gets it from state.outbox. */
export function emit(s: GameState, ev: GameEvent): void {
  s.pending.push(ev)
}

export function newId(s: GameState, prefix: string): string {
  return `${prefix}${s.nextId++}`
}

/** Every number the toasts run on. */
export const TOAST = {
  /** Seconds a toast stays up, counted only while the player can see it (toastSeen). Bad news stays longer. */
  ttlSec: { info: 5, good: 5, hype: 5, bad: 10 } as Record<Toast['tone'], number>,
  /** Each side keeps at most this many. */
  perSide: 4,
  /**
   * At a laptop, the shell draws another side's toasts (the room's, and the other laptop's once mods.crossAlerts
   * is on) in a small slot at the screen's edge that holds this many, the newest (shell/DayScreen.css).
   */
  slot: 1,
}

/**
 * True while the player can see toast `t`, so its clock runs: all of a laptop's own toasts while you look at it
 * (not while a lock screen, the door or a favour has you), the room's anywhere you stand (walking, eating, out of
 * the apartment), and at a laptop the newest of the room's and (with mods.crossAlerts) of the other laptop's, the
 * ones its edge slot shows. Anywhere else a toast waits for you, so nothing that went wrong drops off before you have
 * looked; a burst at the other laptop shows in the slot one by one, newest first.
 */
export function toastSeen(s: GameState, t: Toast): boolean {
  const view = s.player.view
  if (!isSeat(view)) return t.side === 'room'
  if (t.side === view) return isLookingAt(s, view)
  if (t.side !== 'room' && !s.mods.crossAlerts) return false
  const side = s.toasts.filter((x) => x.side === t.side)
  return side.indexOf(t) >= side.length - TOAST.slot
}

/**
 * Raise a toast on `side`. The same words again bring the old one back to the front. Past TOAST.perSide the
 * side drops its oldest toast that is not bad news (bad news only once nothing else is left); the new one stays.
 */
export function toast(s: GameState, text: string, tone: Toast['tone'] = 'info', side: Toast['side'] = 'room'): void {
  const id = s.nextId++
  s.toasts = s.toasts.filter((t) => t.side !== side || t.text !== text)
  const older = s.toasts.filter((t) => t.side === side)
  if (older.length >= TOAST.perSide) {
    const drop = older.find((t) => t.tone !== 'bad') ?? older[0]!
    s.toasts = s.toasts.filter((t) => t !== drop)
  }
  s.toasts.push({ id, text, tone, side, ttl: TOAST.ttlSec[tone] })
  emit(s, { type: 'toast', toastId: id })
}

/** Run the clocks of the toasts the player can see, and drop the ones that are done. */
export function tickToasts(s: GameState, dt: number): void {
  for (const t of s.toasts) if (toastSeen(s, t)) t.ttl -= dt
  s.toasts = s.toasts.filter((t) => t.ttl > 0)
}

/** True when the player's hands are on `view`: looking at it, not on the way somewhere or otherwise busy, day running. */
export function canUse(s: GameState, view: View): boolean {
  return s.clock.phase === 'day' && !s.clock.paused && isLookingAt(s, view)
}

/**
 * True when the player can see `view` right now (for attention accounting): there, not busy, and not on the way
 * somewhere (a goTo). Behind the work laptop's lock screen (work.signin) you see nothing of the work laptop until
 * the code is in.
 */
export function isLookingAt(s: GameState, view: View): boolean {
  const p = s.player
  return p.view === view && p.busy === null && p.goTo === null && !(view === 'work' && s.work.signin !== null)
}

/** The place you stand in, or null while you sit at a laptop. */
export function standingIn(s: GameState): Place | null {
  const v = s.player.view
  return isSeat(v) ? null : v
}

/** True when you stand within reach of the spot `id`, hands free, day running: where an action that needs you there lands. */
export function canUseAt(s: GameState, id: SpotId): boolean {
  const sp = findSpot(id)
  return !!sp && canUse(s, sp.place) && within(whereOf(s.player), sp)
}

/** Hands busy for `sec` right where you are (eating, a favour, taking a delivery): you stay put. */
export function busyHere(s: GameState, kind: Busy['kind'], label: string, sec: number): Busy {
  return { kind, label, remaining: sec, total: sec, then: s.player.view, thenX: s.player.x }
}

/** Whole seconds of play that ended during this tick, so a cost by the second lands once a second. */
export function secondsCrossed(s: GameState, dt: number): number {
  const now = s.clock.elapsedSec + 1e-9
  return Math.floor(now) - Math.floor(now - dt)
}

export function isWorkHours(s: GameState): boolean {
  return s.clock.minute >= DAY_START_MIN && s.clock.minute < WORK_END_MIN
}

const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
/** The day of the week of a day of the run: day 1 is a Monday (its date is ui/work/Chrome dateOf). */
export function weekdayOf(day: number): string {
  return WEEKDAY[day % 7]!
}

/** "9:05 AM" from minutes since midnight (handles past-midnight). */
export function fmtClock(minute: number): string {
  const m = Math.floor(minute) % 1440
  const h24 = Math.floor(m / 60)
  const mm = String(m % 60).padStart(2, '0')
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h12}:${mm} ${h24 < 12 ? 'AM' : 'PM'}`
}

export function fmtMoney(n: number): string {
  const sign = n < 0 ? '-' : ''
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`
}

/** End the run. The first ending wins. `cause`: what did it, in plain words. */
export function endGame(s: GameState, kind: Ending['kind'], title: string, text: string, rank = '', cause?: string): void {
  if (s.ending) return
  s.ending = { kind, title, text, days: s.clock.day, rank, ...(cause ? { cause } : {}) }
  s.clock.phase = kind === 'won' ? 'won' : 'lost'
  emit(s, { type: 'ended', kind })
}
