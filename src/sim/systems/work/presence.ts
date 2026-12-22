// Your status dot. In work hours, awayGraceSec without looking at the work laptop shows you Away:
// pings come faster, some of them are "you there?", job security drains, and the laptop locks. The mouse jiggler
// keeps the dot Active, which stops all four, but not the compounding of misses while you are off the laptop
// (shared.isAway). Sitting down at the locked laptop shows its lock screen until you type the code (work.signin).
import type { GameState } from '../../types'
import { emit, isLookingAt } from '../../util'
import { randInt } from '../../rng'
import { adjustSecurity } from '../job'
import { WORK } from './tuning'
import { REASON, isAway } from './shared'

function setPresence(s: GameState, presence: 'active' | 'away'): void {
  if (presence === s.work.presence) return
  s.work.presence = presence
  emit(s, { type: 'presence', presence })
}

export function tickPresence(s: GameState, dt: number): void {
  const w = s.work
  const looking = isLookingAt(s, 'work')
  w.awaySec = looking ? 0 : w.awaySec + dt
  // isAway's `!looking` keeps you Active at the laptop even when awayGraceSec is 0.
  setPresence(s, isAway(s) && !s.mods.autoPresence ? 'away' : 'active')
  if (w.presence !== 'away') return
  // The drain lands once per whole second of play: one security event a second rather than ten.
  const seconds = Math.floor(s.clock.elapsedSec) - Math.floor(s.clock.elapsedSec - dt)
  if (seconds > 0) adjustSecurity(s, -WORK.presence.awayDrainPerSec * seconds, REASON.away, 'away')
}

/**
 * (user, 2026-11-27) "The alerts that you get on your work computer are better: they're easier and you don't have
 * to parse anything. But [the feed] has the advantage that you don't have to get up and get back in. You don't
 * have to change positions."
 *
 * Getting back in is the cost: the work laptop locks the moment you show Away, and sitting down at it again asks for
 * a code (sitDownAtWork). Locked is the Away status itself, not a timer of its own, so the mouse jiggler keeps the
 * laptop unlocked and the lock lifts after work hours like the status does.
 */
export function workLocked(s: GameState): boolean {
  return s.work.presence === 'away'
}

/**
 * (user, 2026-11-27) True while the locked work laptop tells you nothing from anywhere else: no light, no sound, no
 * toast, no flash. Cross-laptop alerts (mods.crossAlerts) still come through, like notifications on a phone; the
 * light stays dark either way.
 */
export function workSilent(s: GameState): boolean {
  return workLocked(s) && !s.mods.crossAlerts
}

// ---------- the lock screen ----------
// (user, 2026-11-28) "I do like the thing where it locks and you have to sit down and unlock it or at least it could
// be until you get a code." Sitting down at the locked laptop shows its lock screen and texts a code to your phone,
// which arrives WORK.presence.codeSec later. Type its digits in order and you are in on the last one. A wrong digit
// clears what you typed; the code stays the same. Walk away and the code is dropped: next time a new one is sent.
// Until the last digit you still show Away (the drain runs on), and the laptop tells you nothing (util isLookingAt).
// It is state, not a busy: your hands are free, so you can type, and you can get up and leave.

/** Sat at the locked work laptop, behind its lock screen, with your hands free: digits go to the code. */
export function atLockScreen(s: GameState): boolean {
  const p = s.player
  return s.work.signin !== null && s.clock.phase === 'day' && !s.clock.paused && p.view === 'work' && p.busy === null
}

/** You just sat down at the work laptop (core.ts). Locked, it shows the lock screen and texts you a code. */
export function sitDownAtWork(s: GameState): void {
  if (!workLocked(s) || s.work.signin) return
  const n = WORK.presence.codeDigits
  const code = String(randInt(s, 0, 10 ** n - 1)).padStart(n, '0')
  s.work.signin = { code, codeIn: WORK.presence.codeSec, typed: 0 }
}

/**
 * Runs before presence each tick. The code reaches your phone; a lock screen you walked away from (or were pulled
 * from, to the door) drops its code; one the lock no longer stands behind (work hours over, the jiggler) goes.
 */
export function tickSignIn(s: GameState, dt: number): void {
  const si = s.work.signin
  if (!si) return
  if (s.player.view !== 'work' || s.player.busy || !workLocked(s)) {
    s.work.signin = null
    return
  }
  if (si.codeIn <= 0) return
  si.codeIn = Math.max(0, si.codeIn - dt)
  if (si.codeIn === 0) emit(s, { type: 'signIn', step: 'code' })
}

/** One digit typed at the lock screen. Before the code arrives every digit is wrong. */
export function typeCodeDigit(s: GameState, digit: number): void {
  const si = s.work.signin
  if (!si || !atLockScreen(s)) return
  if (si.codeIn > 0 || String(digit) !== si.code[si.typed]) {
    si.typed = 0
    emit(s, { type: 'signIn', step: 'wrong' })
    return
  }
  si.typed += 1
  if (si.typed < si.code.length) return
  // In: you are at the laptop, so you show Active again at once.
  s.work.signin = null
  s.work.awaySec = 0
  setPresence(s, 'active')
  emit(s, { type: 'signIn', step: 'in' })
}
