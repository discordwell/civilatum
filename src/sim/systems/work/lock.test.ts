// (user, 2026-11-27) "The alerts that you get on your work computer are better: they're easier and you don't have
// to parse anything. But [the feed] has the advantage that you don't have to get up and get back in."
// (user, 2026-11-28) "I do like the thing where it locks and you have to sit down and unlock it or at least it
// could be until you get a code."
// The work laptop locks when you show Away; sitting back down at it shows its lock screen, a code reaches your phone
// WORK.presence.codeSec later, and you are in on its last digit. Played through createGame / dispatch / step; every
// number comes from the tuning tables.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch } from '../../core'
import { viewTripSec } from '../../world'
import { TICK_SEC, WORK_END_MIN } from '../../types'
import type { Action, GameEvent, GameState } from '../../types'
import { canUse } from '../../util'
import { BASE_MODS } from '../upgrades'
import { all, lookAt, playUntil, routine, settled, typeTheCode, workTheJob } from '../../testkit'
import { WORK, atLockScreen, workLocked } from '.'

const DESK_TO_BED = viewTripSec('work', 'home') // the walk across the room, and the sit

const GRACE = BASE_MODS.awayGraceSec
const CODE_SEC = WORK.presence.codeSec

/** `sec` of play, to the tick: a wait lands on the first tick boundary at or after it. */
function tookAbout(sec: number, expected: number): void {
  expect(sec).toBeGreaterThanOrEqual(expected - 1e-6)
  expect(sec).toBeLessThanOrEqual(expected + TICK_SEC + 1e-6)
}

/** Day 1 under way with mail arriving, nothing timing out and the hackers held still. */
function workday(seed = 3): GameState {
  const s = createGame(seed)
  s.mods.probeRate = 0
  s.mods.dropInRate = 0 // nobody at your door: the lock on its own
  s.mods.emailTimeMult = 100
  s.mods.pingTimeMult = 100
  dispatch(s, { type: 'clock/startDay' })
  return s
}

/** Off to the home laptop until the work laptop locks. Returns how long that took. */
function lockOut(s: GameState): number {
  lookAt(s, 'home')
  const t0 = s.clock.elapsedSec
  playUntil(s, workLocked, undefined, GRACE + 5)
  return s.clock.elapsedSec - t0
}

/** Locked out, then back across the room to the work laptop: sat at its lock screen. Returns the events. */
function sitAtLock(s: GameState): GameEvent[] {
  lockOut(s)
  playUntil(s, (st) => st.player.view === 'home' && !st.player.busy)
  dispatch(s, { type: 'player/look', view: 'work' })
  return playUntil(s, atLockScreen, undefined, DESK_TO_BED + 1)
}

/** Type `digits` at the lock screen, one dispatch each. Returns the sign-in events they raised. */
function type(s: GameState, digits: string): string[] {
  s.outbox = []
  for (const d of digits) dispatch(s, { type: 'work/codeDigit', digit: Number(d) })
  return s.outbox.flatMap((e) => (e.type === 'signIn' ? [`signIn:${e.step}`] : []))
}

const wrongDigit = (right: string): string => String((Number(right) + 1) % 10)

/** A fresh code on its way: none of it typed, and sent the tick you sat down (that tick counts toward it). */
function freshCode(s: GameState): void {
  expect(s.work.signin).toMatchObject({ typed: 0 })
  expect(s.work.signin!.codeIn).toBeGreaterThan(CODE_SEC - TICK_SEC - 1e-9)
  expect(s.work.signin!.codeIn).toBeLessThanOrEqual(CODE_SEC)
}

describe('the work laptop locks when you show Away', () => {
  it('locks at the Away grace; sitting back down shows the lock screen, and nothing on it can be acted on until the code is in', () => {
    const s = workday()
    expect(lockOut(s)).toBeGreaterThanOrEqual(GRACE)
    expect(s.clock.elapsedSec).toBeLessThan(GRACE + 1)
    expect(s.work.presence).toBe('away')
    playUntil(s, (st) => st.work.emails.some((e) => e.state === 'open') && !st.player.busy)
    const email = s.work.emails.find((e) => e.state === 'open')!

    dispatch(s, { type: 'player/look', view: 'work' })
    const left = s.clock.elapsedSec
    playUntil(s, (st) => st.player.view === 'work' && !st.player.busy, undefined, DESK_TO_BED + 1)
    // Sat down: the lock screen, and the code on its way to your phone.
    freshCode(s)
    expect(s.work.signin!.code).toMatch(new RegExp(`^[0-9]{${WORK.presence.codeDigits}}$`))
    expect(atLockScreen(s)).toBe(true)
    const tries = (st: GameState): Action[] => [
      { type: 'work/typeReply', emailId: email.id, keys: 5 },
      { type: 'work/archive', emailIds: [email.id] },
      { type: 'work/respond', emailId: email.id },
      { type: 'work/app', app: 'chat' },
      ...st.work.pings.filter((p) => p.state === 'open').map((p): Action => ({ type: 'work/ping', pingId: p.id, reply: 0 })),
      ...st.work.meetings.map((m): Action => ({ type: 'work/joinMeeting', meetingId: m.id })),
    ]
    const events = playUntil(s, (st) => st.work.signin!.codeIn <= 0, (st) => {
      for (const a of tries(st)) dispatch(st, a)
    })
    tookAbout(s.clock.elapsedSec - left, DESK_TO_BED + CODE_SEC) // the walk, then the text
    expect(events.some((e) => e.type === 'signIn' && e.step === 'code')).toBe(true)
    // The code is on your phone; three of its digits in, you are still locked out and still Away.
    const code = s.work.signin!.code
    expect(type(s, code.slice(0, 3))).toEqual([])
    for (const a of tries(s)) dispatch(s, a)
    expect(s.work.presence).toBe('away')
    expect(canUse(s, 'work')).toBe(false)
    expect(email).toMatchObject({ state: 'open', replyTyped: 0 })
    expect(s.work.app).toBe('mail')
    expect(s.work.pings.every((p) => p.state === 'open' || p.state === 'missed')).toBe(true)

    // The last digit: in. The laptop is yours, and you show Active at once.
    expect(type(s, code.slice(3))).toEqual(['signIn:in'])
    expect(s.work.signin).toBeNull()
    expect(s.work.presence).toBe('active')
    expect(workLocked(s)).toBe(false)
    dispatch(s, { type: 'work/archive', emailIds: [email.id] })
    expect(email.state).not.toBe('open')
  })

  it('takes every digit before the code arrives as wrong', () => {
    const s = workday()
    sitAtLock(s)
    const code = s.work.signin!.code
    expect(type(s, code[0]!)).toEqual(['signIn:wrong'])
    expect(s.work.signin).toMatchObject({ typed: 0, code })
  })

  it('clears what you typed on a wrong digit and buzzes; the code stays the same', () => {
    const s = workday()
    sitAtLock(s)
    playUntil(s, (st) => st.work.signin!.codeIn <= 0)
    const code = s.work.signin!.code
    expect(type(s, code.slice(0, 2))).toEqual([])
    expect(s.work.signin!.typed).toBe(2)
    expect(type(s, wrongDigit(code[2]!))).toEqual(['signIn:wrong'])
    expect(s.work.signin).toMatchObject({ typed: 0, code })
    // Starting over from the first digit gets you in.
    expect(type(s, code)).toEqual(['signIn:in'])
    expect(workLocked(s)).toBe(false)
  })

  it('drops the code when you walk away from the lock screen; next time a new one is sent', () => {
    const s = workday()
    sitAtLock(s)
    playUntil(s, (st) => st.work.signin!.codeIn <= 0)
    const first = s.work.signin!.code
    type(s, first.slice(0, 2))
    dispatch(s, { type: 'player/look', view: 'home' })
    playUntil(s, () => false, undefined, TICK_SEC)
    expect(s.work.signin).toBeNull()
    expect(workLocked(s)).toBe(true)
    playUntil(s, (st) => st.player.view === 'home' && !st.player.busy)
    // Back again: a fresh code, on its way again, none of it typed.
    dispatch(s, { type: 'player/look', view: 'work' })
    playUntil(s, atLockScreen, undefined, DESK_TO_BED + 1)
    freshCode(s)
    expect(s.work.signin!.code).not.toBe(first)
  })

  it('keeps you Away behind the lock screen: the drain runs on until the last digit', () => {
    const s = workday()
    sitAtLock(s)
    const before = s.job.security
    playUntil(s, () => false, undefined, 3)
    expect(s.work.presence).toBe('away')
    expect(s.job.security).toBeLessThan(before - 2 * WORK.presence.awayDrainPerSec + 1e-6)
    expect(s.job.today.secAtWork).toBe(0) // the lock screen is not time at the work laptop
  })

  it('costs only the walk when you come back inside the grace', () => {
    const s = workday()
    lookAt(s, 'home')
    playUntil(s, () => false, undefined, GRACE - 3)
    expect(workLocked(s)).toBe(false)
    dispatch(s, { type: 'player/look', view: 'work' })
    const t0 = s.clock.elapsedSec
    playUntil(s, (st) => canUse(st, 'work'))
    tookAbout(s.clock.elapsedSec - t0, DESK_TO_BED)
    expect(s.work.signin).toBeNull()
  })

  it('never locks behind the mouse jiggler', () => {
    const s = workday()
    s.mods.autoPresence = true
    lookAt(s, 'home')
    playUntil(s, workLocked, undefined, GRACE * 3)
    expect(workLocked(s)).toBe(false)
    dispatch(s, { type: 'player/look', view: 'work' })
    playUntil(s, (st) => st.player.view === 'work' && !st.player.busy)
    expect(s.work.signin).toBeNull()
    expect(canUse(s, 'work')).toBe(true)
  })

  it('shows the lock screen when you come back to it from the door or a favor, too', () => {
    const s = workday()
    lockOut(s)
    playUntil(s, settled)
    s.player.busy = { kind: 'favor', label: 'A neighbour needs a hand', remaining: 1, total: 1, then: 'work', thenX: 12 }
    playUntil(s, (st) => st.player.busy?.kind !== 'favor')
    expect(s.player.view).toBe('work')
    freshCode(s)
  })

  it('lifts with the Away status when work hours end, lock screen and all', () => {
    const s = workday()
    sitAtLock(s)
    s.clock.minute = WORK_END_MIN - 0.5
    playUntil(s, (st) => !workLocked(st) && st.work.signin === null, undefined, 2)
    expect(s.work.presence).toBe('active')
    expect(canUse(s, 'work')).toBe(true)
  })

  it('a game saved at the lock screen and loaded continues exactly as the live one', () => {
    // Half a minute at home (past the grace), a quarter at work: every return is a lock screen and a code.
    const player = all(routine([['home', GRACE + 5], ['work', 15]]), workTheJob)
    const live = createGame(41)
    dispatch(live, { type: 'clock/startDay' })
    playUntil(live, (st) => st.work.signin !== null && st.work.signin.codeIn > 0 && st.work.signin.codeIn < CODE_SEC / 2, player, 300)
    expect(atLockScreen(live)).toBe(true)
    const loaded = JSON.parse(JSON.stringify(live)) as GameState
    let signIns = 0
    for (const s of [live, loaded]) {
      let was = true
      playUntil(s, () => false, (st) => {
        player(st)
        const now = st.work.signin !== null
        if (now && !was && s === live) signIns++
        was = now
      }, 240)
    }
    expect(signIns).toBeGreaterThanOrEqual(3)
    expect(live.stats.emailsDone).toBeGreaterThan(0)
    expect(JSON.stringify(loaded)).toBe(JSON.stringify(live))
  })

  it('lets the scripted official type its way in', () => {
    const s = workday()
    sitAtLock(s)
    playUntil(s, (st) => st.work.signin === null, typeTheCode, CODE_SEC + 2)
    expect(s.work.signin).toBeNull()
    expect(canUse(s, 'work')).toBe(true)
  })
})
